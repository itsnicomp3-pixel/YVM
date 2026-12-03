// Your Virtual Manager: servidor. Sirve la web y la app, y responde la API en /api/*.
// Uso: npm start   (puerto 4420, o PORT=xxxx). Las claves van en .env (ver .env.example).
// Cada DJ tiene su cuenta (correo + contraseña); la sesión vive en una cookie HttpOnly.
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, unlink } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';

const raiz = dirname(fileURLToPath(import.meta.url));
process.chdir(raiz);
if (existsSync('.env')) {
  for (const linea of readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const m = linea.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (m && m[2] && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const { leer } = await import('./lib/db.mjs');
const { geocodificar } = await import('./lib/lugares.mjs');
const B = await import('./lib/base.mjs');
const C = await import('./lib/cuentas.mjs');
const M = await import('./lib/motor.mjs');
const { googleActivo } = await import('./lib/google.mjs');
const { escribirBorrador, buscarEnWeb, iaActiva, plantilla } = await import('./lib/ia.mjs');
const { enviarCorreo, correoActivo, PROVEEDORES, adivinarProveedor, cifrar, probarConexion, olvidarTransporte, enviarComoDj } = await import('./lib/correo.mjs');
const E = await import('./lib/envios.mjs');
const I = await import('./lib/idiomas.mjs');

let URL_PUBLICA = (process.env.PUBLIC_URL || (process.env.RAILWAY_PUBLIC_DOMAIN ? 'https://' + process.env.RAILWAY_PUBLIC_DOMAIN : '')).replace(/\/$/, ''); // p. ej. https://yourvirtualmanager.com
const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2' };
const privado = /^\/(data|lib|node_modules|\.git|\.nvmrc|railway\.json|\.env|\.taste-skill|server\.mjs|package)/;
const DIR_FOTOS = join(raiz, 'data', 'fotos');

class Fallo extends Error { constructor(msg, status = 400) { super(msg); this.status = status; } }

async function crudo(req, max) {
  const partes = []; let n = 0;
  for await (const c of req) { n += c.length; if (n > max) throw new Fallo('El archivo es demasiado grande', 413); partes.push(c); }
  return Buffer.concat(partes);
}
// JSON, formulario o multipart (los archivos llegan como File)
async function cuerpo(req, max = 200_000) {
  const buf = await crudo(req, max);
  const ct = req.headers['content-type'] || '';
  if (!buf.length) return {};
  if (ct.includes('application/json')) { try { return JSON.parse(buf.toString('utf8')); } catch { throw new Fallo('Datos inválidos'); } }
  if (ct.includes('multipart/form-data') || ct.includes('urlencoded')) {
    const fd = await new Response(buf, { headers: { 'content-type': ct } }).formData();
    return Object.fromEntries(fd.entries());
  }
  throw new Fallo('Formato no soportado');
}

const limpio = (v, n = 400) => String(v ?? '').trim().slice(0, n);
const leerCookie = (req, nombre) => (req.headers.cookie || '').split(/;\s*/).map(c => c.split('=')).find(([k]) => k === nombre)?.[1] || '';
// Detrás del proxy de Railway (o con TRUST_PROXY=1) la IP real del visitante viene en la cabecera del proxy
const DETRAS_DE_PROXY = !!(process.env.RAILWAY_ENVIRONMENT || process.env.TRUST_PROXY);
// Sin PUBLIC_URL fija (túnel de Cloudflare, cuyo enlace cambia): se toma de la primera visita por https
const FIJA = !!URL_PUBLICA;
// Una visita por un túnel (Cloudflare, localhost.run): dominio público, no localhost ni una IP. Los túneles sirven por https.
const porTunel = (req) => DETRAS_DE_PROXY && /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(String(req.headers.host || '')) && !/^(localhost|\d+\.\d+\.\d+\.\d+)/.test(req.headers.host);
const recordarDireccion = (req) => {
  if (!FIJA && porTunel(req)) URL_PUBLICA = 'https://' + req.headers.host;
};
const ipDe = (req) => (DETRAS_DE_PROXY && (req.headers['cf-connecting-ip'] || req.headers['x-real-ip'] || String(req.headers['x-forwarded-for'] || '').split(',')[0].trim())) || req.socket.remoteAddress || '';
const seguro = (req) => req.headers['x-forwarded-proto'] === 'https' || porTunel(req) || URL_PUBLICA.startsWith('https');
function ponerCookie(res, req, token, maxAge) {
  res.setHeader('Set-Cookie', `yvm=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${seguro(req) ? '; Secure' : ''}`);
}

// ---------- redes sociales: acepta @usuario o el enlace, y comprueba que el enlace sea de esa red
const REDES = {
  instagram: { nombre: 'Instagram', re: /(^|\.)instagram\.com$/, base: 'https://instagram.com/' },
  tiktok: { nombre: 'TikTok', re: /(^|\.)tiktok\.com$/, base: 'https://www.tiktok.com/@' },
  soundcloud: { nombre: 'SoundCloud', re: /(^|\.)soundcloud\.com$/, base: 'https://soundcloud.com/' },
  mixcloud: { nombre: 'Mixcloud', re: /(^|\.)mixcloud\.com$/, base: 'https://www.mixcloud.com/' },
  spotify: { nombre: 'Spotify', re: /(^|\.)spotify\.com$/ },
  youtube: { nombre: 'YouTube', re: /(^|\.)(youtube\.com|youtu\.be)$/, base: 'https://www.youtube.com/@' },
  beatport: { nombre: 'Beatport', re: /(^|\.)beatport\.com$/ },
  ra: { nombre: 'Resident Advisor', re: /(^|\.)(ra\.co|residentadvisor\.net)$/ },
  facebook: { nombre: 'Facebook', re: /(^|\.)(facebook\.com|fb\.com)$/, base: 'https://facebook.com/' },
  web: { nombre: 'tu web', re: /\./ },
};
function normalizarRed(k, v) {
  const r = REDES[k]; v = limpio(v, 300);
  if (!v) return '';
  if (r.base && /^@?[\w.-]{2,40}$/.test(v) && !/\.(com|co|net|org|io|me)$/i.test(v)) return r.base + v.replace(/^@/, '');
  if (!/^https?:\/\//i.test(v)) v = 'https://' + v;
  let u; try { u = new URL(v); } catch { throw new Fallo(`El enlace de ${r.nombre} no es válido.`); }
  if (!r.re.test(u.hostname.replace(/^www\./, '').toLowerCase())) throw new Fallo(`Ese enlace no es de ${r.nombre}. Pega el enlace de tu perfil.`);
  u.protocol = 'https:';
  return u.href;
}

// ---------- idiomas: el de la app y el de las propuestas, según el país de la ciudad del DJ
function idiomasDe(c) {
  const pais = c?.perfil?.geo?.pais || '';
  return { pais, idioma: c?.perfil?.idioma || (c ? I.idiomaApp(pais) : ''), idiomaAuto: I.idiomaApp(pais), idiomaMensajes: I.idiomaMensajes(pais),
    idiomasApp: I.IDIOMAS_APP, idiomasMensajes: I.IDIOMAS_MSG };
}
const idiomaMsg = (b, c) => I.IDIOMAS_MSG[b.idioma] ? b.idioma : I.idiomaMensajes(c.perfil.geo?.pais);

// ---------- vista de la cuenta para el panel, los borradores y la página pública
const urlFoto = (c) => c.foto ? `/api/foto/${c.foto}` : '';
const urlPerfil = (c) => `${URL_PUBLICA}/dj/${c.slug}`;
const paraPanel = (c) => ({ correo: c.correo, slug: c.slug, foto: urlFoto(c), perfil: c.perfil, perfilUrl: urlPerfil(c) });
const conEnlace = (c) => ({ ...c.perfil, perfilPublico: URL_PUBLICA ? urlPerfil(c) : '' }); // un enlace a localhost no le sirve a un club

const CAMPOS = ['generos', 'bpm', 'bio', 'mix', 'presskit', 'fechas', 'cache', 'notas', 'correo'];

async function datosPerfil(b, previo = {}) {
  const nombre = limpio(b.nombre ?? previo.nombre, 80), ciudad = limpio(b.ciudad ?? previo.ciudad, 120);
  if (!nombre) throw new Fallo('Escribe tu nombre artístico.');
  if (!ciudad) throw new Fallo('Escribe tu ciudad.');
  const geo = previo.geo?.pais && previo.ciudad === ciudad ? previo.geo : await geocodificar(ciudad).catch(e => { throw new Fallo(e.message); });
  const p = { ...previo, nombre, ciudad, geo, rango: Math.max(5, Math.min(700, parseInt(b.rango, 10) || previo.rango || 80)), actualizado: new Date().toISOString() };
  for (const c of CAMPOS) if (c in b) p[c] = limpio(b[c], c === 'bio' || c === 'notas' ? 1200 : 300);
  if ('idioma' in b) p.idioma = I.IDIOMAS_APP[b.idioma] ? b.idioma : ''; // '' = según el país
  for (const c of ['mix', 'presskit']) if (p[c] && !/^https?:\/\//i.test(p[c])) p[c] = 'https://' + p[c];
  if ('mostrarCorreo' in b) p.mostrarCorreo = b.mostrarCorreo === true || b.mostrarCorreo === 'on' || b.mostrarCorreo === 'true';
  // redes: objeto { instagram: '...' } (panel) o campos sueltos red_instagram (formularios)
  const redes = { ...(previo.redes || {}) };
  if (!redes.instagram && previo.instagram) { try { redes.instagram = normalizarRed('instagram', previo.instagram); } catch {} }
  for (const k of Object.keys(REDES)) {
    const v = b.redes && k in b.redes ? b.redes[k] : `red_${k}` in b ? b[`red_${k}`] : undefined;
    if (v !== undefined) redes[k] = normalizarRed(k, v);
  }
  p.redes = redes;
  delete p.instagram;
  return p;
}

// ---------- foto de perfil: JPG, PNG o WebP de hasta 5 MB, comprobada por su contenido (no por el nombre)
function tipoImagen(buf) {
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP') return 'webp';
  return null;
}

// ---------- rutas públicas (sin sesión)
const publicas = {
  'GET /api/estado': async (req, url, uid) => {
    const c = uid && C.cuenta(uid);
    return { sesion: !!c, cuenta: c ? paraPanel(c) : null, perfil: c?.perfil || null, ia: iaActiva(), correo: !!(c && C.correoDe(uid)), google: googleActivo(),
      mensajes: c ? C.mensajes(uid).length : 0, ...idiomasDe(c) };
  },

  // Crear cuenta: desde la web (formulario corto) o desde el panel
  'POST /api/registro': async (req, url, _uid, res) => {
    const b = await cuerpo(req);
    const marcar = C.frenar('registro:' + ipDe(req));
    const perfil = await datosPerfil(b);
    perfil.correo = limpio(b.correo, 200).toLowerCase();
    let id;
    try { id = C.registrar({ correo: b.correo, clave: b.clave, perfil }); }
    catch (e) { marcar(); throw new Fallo(e.message, /Ya hay/.test(e.message) ? 409 : 400); }
    // La primera cuenta hereda el perfil, los mensajes y los estados de la versión de un solo DJ
    const viejo = await leer();
    if (B.db.prepare('SELECT COUNT(*) n FROM usuarios').get().n === 1 && (viejo.perfil || viejo.mensajes?.length)) {
      const estados = Object.fromEntries(B.db.prepare(`SELECT id, estado FROM lugares WHERE estado IS NOT NULL AND estado != 'nuevo'`).all().map(r => [r.id, r.estado]));
      C.heredarDatosViejos(id, viejo, estados);
    }
    const s = C.abrirSesion(id);
    ponerCookie(res, req, s.token, s.maxAge);
    M.despertar();
    return { ok: true, cuenta: paraPanel(C.cuenta(id)) };
  },

  'POST /api/entrar': async (req, url, _uid, res) => {
    const b = await cuerpo(req);
    const correo = limpio(b.correo, 200).toLowerCase();
    const marcarIp = C.frenar('ip:' + ipDe(req)), marcarCorreo = C.frenar('correo:' + correo);
    let id;
    try { id = C.entrar({ correo, clave: b.clave }); } catch (e) { marcarIp(); marcarCorreo(); throw new Fallo(e.message, 401); }
    const s = C.abrirSesion(id);
    ponerCookie(res, req, s.token, s.maxAge);
    return { ok: true, cuenta: paraPanel(C.cuenta(id)) };
  },

  // Olvidé mi contraseña: siempre responde igual, exista o no la cuenta, para no delatar correos registrados
  'POST /api/olvide': async (req) => {
    const b = await cuerpo(req);
    const correo = limpio(b.correo, 200).toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo)) throw new Fallo('Escribe un correo válido.');
    C.frenar('olvide:' + ipDe(req))();
    C.frenar('olvide:' + correo)();
    const t = C.pedirRestablecer(correo);
    if (t) {
      const enlace = `${URL_PUBLICA || `http://localhost:${port}`}/app.html#restablecer=${t.token}`;
      if (correoActivo()) {
        await enviarCorreo({ para: correo, asunto: 'Cambia tu contraseña de Your Virtual Manager',
          cuerpo: `Hola,\n\nPediste cambiar la contraseña de tu cuenta. Abre este enlace para elegir una nueva:\n\n${enlace}\n\nEl enlace sirve una sola vez y vence en ${t.minutos} minutos. Si no lo pediste, ignora este correo: tu contraseña sigue igual.\n\nYour Virtual Manager` })
          .catch(e => console.error('No se pudo enviar el correo para cambiar la contraseña:', e.message));
      } else {
        // Sin SMTP configurado, el enlace queda en la consola del servidor (app local)
        console.log(`\n[Olvidé mi contraseña] ${correo}: ${enlace}\n(vence en ${t.minutos} min; configura SMTP en .env para enviarlo por correo)\n`);
      }
    }
    return { ok: true, porCorreo: correoActivo() };
  },

  'GET /api/restablecer': async (req, url) => ({ valido: !!C.enlaceValido(url.searchParams.get('t')) }),

  'POST /api/restablecer': async (req, url, _uid, res) => {
    const b = await cuerpo(req);
    const marcar = C.frenar('restablecer:' + ipDe(req));
    let id;
    try { id = C.usarRestablecer(b.token, b.nueva); } catch (e) { marcar(); throw new Fallo(e.message); }
    const s = C.abrirSesion(id);
    ponerCookie(res, req, s.token, s.maxAge);
    return { ok: true };
  },

  'POST /api/salir': async (req, url, _uid, res) => {
    C.cerrarSesion(leerCookie(req, 'yvm'));
    ponerCookie(res, req, '', 0);
    return { ok: true };
  },

  // Perfil público de booking: lo que ve un club cuando abre el enlace del DJ
  'GET /api/publico': async (req, url) => {
    const c = C.porSlug(url.searchParams.get('dj'));
    if (!c) throw new Fallo('Este perfil no existe', 404);
    const p = c.perfil;
    return { nombre: p.nombre, ciudad: String(p.ciudad || '').split(',')[0], generos: p.generos || '', bpm: p.bpm || '', bio: p.bio || '',
      mix: p.mix || '', presskit: p.presskit || '', fechas: p.fechas || '', redes: p.redes || {}, foto: urlFoto(c),
      correo: p.mostrarCorreo ? p.correo || c.correo : '' };
  },
};

// ---------- rutas con sesión
const privadas = {
  'POST /api/perfil': async (req, url, uid) => {
    const b = await cuerpo(req);
    const p = await datosPerfil(b, C.cuenta(uid).perfil);
    M.despertar();
    return { ok: true, cuenta: paraPanel(C.guardarPerfil(uid, p)) };
  },

  'POST /api/foto': async (req, url, uid) => {
    const b = await cuerpo(req, 6_000_000);
    const f = b.foto;
    if (!f || typeof f === 'string') throw new Fallo('Elige una foto.');
    if (f.size > 5_000_000) throw new Fallo('La foto pesa más de 5 MB. Usa una más liviana.', 413);
    const buf = Buffer.from(await f.arrayBuffer());
    const ext = tipoImagen(buf);
    if (!ext) throw new Fallo('La foto debe ser JPG, PNG o WebP.');
    await mkdir(DIR_FOTOS, { recursive: true });
    const archivo = `${uid}-${randomBytes(4).toString('hex')}.${ext}`;
    await writeFile(join(DIR_FOTOS, archivo), buf);
    const antes = C.cuenta(uid).foto;
    C.ponerFoto(uid, archivo);
    if (antes) unlink(join(DIR_FOTOS, antes)).catch(() => {});
    return { ok: true, cuenta: paraPanel(C.cuenta(uid)) };
  },

  'POST /api/clave': async (req, url, uid) => {
    const b = await cuerpo(req);
    try { C.entrar({ correo: C.cuenta(uid).correo, clave: b.actual }); } catch { throw new Fallo('La contraseña actual no es correcta.', 401); }
    try { C.cambiarClave(uid, b.nueva); } catch (e) { throw new Fallo(e.message); }
    return { ok: true };
  },

  // Lugares del rango, directo de la base (al instante). El motor sigue llenándola en segundo plano.
  'GET /api/lugares': async (req, url, uid) => {
    const p = C.cuenta(uid).perfil;
    if (!p.geo) throw new Fallo('Completa tu ciudad en el perfil', 409);
    const km = Math.max(1, Math.min(700, parseInt(url.searchParams.get('km'), 10) || p.rango || 80));
    if (km !== p.rango) C.guardarPerfil(uid, { ...p, rango: km });
    M.despertar();
    return { centro: p.geo, km, lugares: M.listar({ ...p, rango: km }, km, uid), motor: M.resumenMotor() };
  },

  'GET /api/motor': async () => M.resumenMotor(),
  'POST /api/motor': async (req) => { const b = await cuerpo(req); M.pausar(b.activo !== false); return M.resumenMotor(); },

  'POST /api/web': async (req, url, uid) => {
    const b = await cuerpo(req);
    const p = C.cuenta(uid).perfil;
    const que = b.que === 'agencias' ? 'agencias' : 'eventos';
    const km = Math.max(5, Math.min(700, parseInt(b.km, 10) || p.rango || 80));
    B.gastar('ia');
    const res = await buscarEnWeb({ perfil: p, centro: p.geo, km, que }).catch(e => { throw new Fallo(e.message, 502); });
    const r = await M.ingerirIA(res, null, p);
    B.anotar('ia', `Búsqueda de ${que} pedida por ${p.nombre}: ${res.length} resultados, ${r.nuevos} nuevos`);
    return { encontrados: res.length, nuevos: r.nuevos, lugares: M.listar({ ...p, rango: km }, km, uid) };
  },

  'POST /api/contacto': async (req, url, uid) => {
    const b = await cuerpo(req);
    const p = C.cuenta(uid).perfil;
    const ver = () => { const l = M.detalle(String(b.id || ''), p, uid); if (!l) throw new Fallo('Ese lugar ya no está en la base', 404); return l; };
    let l = ver();
    if (l.contacto.web) { await M.rastrear(l.id).catch(() => {}); l = ver(); }
    if (!l.contacto.email && iaActiva()) { await M.contactoIA(l.id, p).catch(e => { throw new Fallo(e.message, 502); }); l = ver(); }
    if (!l.contacto.email && !l.contacto.telefono && !l.contacto.instagram) throw new Fallo(iaActiva() ? 'No encontré un contacto público para este lugar.' : 'Su web no muestra contacto. Con la clave de Anthropic puedo buscarlo en toda la web.', 404);
    return { lugar: l };
  },

  // Escribir un borrador para un lugar (con IA o plantilla). Nunca se envía aquí.
  'POST /api/borrador': async (req, url, uid) => {
    const b = await cuerpo(req);
    const c = C.cuenta(uid);
    const l = M.detalle(String(b.lugarId || ''), c.perfil, uid);
    if (!l) throw new Fallo('Ese lugar ya no está en la base', 404);
    const canal = ['correo', 'whatsapp', 'instagram'].includes(b.canal) ? b.canal : 'correo';
    const aprobados = C.mensajes(uid).filter(m => m.estado !== 'borrador' && m.canal === canal);
    const idioma = idiomaMsg(b, c);
    const d = await escribirBorrador({ perfil: conEnlace(c), lugar: l, canal, aprobados, idioma }).catch(e => { throw new Fallo(e.message, 502); });
    const m = { id: C.nuevoId('m'), lugarId: l.id, lugarNombre: l.nombre, canal, para: canal === 'correo' ? (l.contacto?.email || '') : canal === 'whatsapp' ? (l.contacto?.telefono || '') : (l.contacto?.instagram || ''),
      asunto: d.asunto, cuerpo: d.cuerpo, autor: d.autor, idioma, estado: 'borrador', creado: new Date().toISOString() };
    C.guardarMensaje(uid, m);
    return { mensaje: m };
  },

  'GET /api/mensajes': async (req, url, uid) => ({ mensajes: C.mensajes(uid).reverse() }),

  // ---------- el correo propio del DJ: las propuestas salen desde su cuenta
  'GET /api/correo': async (req, url, uid) => {
    const cfg = C.correoDe(uid), c = C.cuenta(uid);
    return { conectado: !!cfg, usuario: cfg?.usuario || '', proveedor: cfg?.proveedor || adivinarProveedor(c.perfil.correo || c.correo),
      host: cfg?.host || '', port: cfg?.port || '', proveedores: PROVEEDORES, sugerido: c.perfil.correo || c.correo, ...E.estado(uid) };
  },
  'POST /api/correo': async (req, url, uid) => {
    const b = await cuerpo(req);
    const proveedor = PROVEEDORES[b.proveedor] ? b.proveedor : 'otro';
    const usuario = limpio(b.usuario, 200).toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(usuario)) throw new Fallo('Escribe el correo desde el que quieres enviar.');
    const clave = String(b.clave || '').replace(/\s+/g, ''); // Google muestra la clave en grupos con espacios
    const previo = C.correoDe(uid);
    if (!clave && !(previo && previo.usuario === usuario)) throw new Fallo('Pega la contraseña de aplicación de tu correo.');
    const host = proveedor === 'otro' ? limpio(b.host, 120) : PROVEEDORES[proveedor].host;
    const port = proveedor === 'otro' ? parseInt(b.port, 10) || 587 : PROVEEDORES[proveedor].port;
    if (!/^([a-z0-9-]+\.)+[a-z]{2,}$|^localhost$|^\d{1,3}(\.\d{1,3}){3}$/i.test(host)) throw new Fallo('Escribe el servidor SMTP de tu correo, por ejemplo smtp.tudominio.com.');
    const marcar = C.frenar('smtp:' + uid);
    const cfg = { proveedor, usuario, host, port, clave: clave ? cifrar(clave) : previo.clave };
    try { await probarConexion(uid, cfg); } catch (e) { marcar(); throw new Fallo(e.message); }
    C.ponerCorreo(uid, cfg);
    return { ok: true, conectado: true, usuario, proveedor };
  },
  'POST /api/correo/prueba': async (req, url, uid) => {
    const cfg = C.correoDe(uid); if (!cfg) throw new Fallo('Primero conecta tu correo.');
    const c = C.cuenta(uid);
    await enviarComoDj(uid, cfg, { para: cfg.usuario, nombre: c.perfil.nombre, asunto: 'Prueba de Your Virtual Manager',
      cuerpo: `Si lees esto, tu correo quedó conectado: las propuestas a los clubs salen desde ${cfg.usuario} y las respuestas te llegan aquí.\n\nYour Virtual Manager` })
      .catch(e => { throw new Fallo(e.message, 502); });
    return { ok: true, para: cfg.usuario };
  },
  'POST /api/correo/quitar': async (req, url, uid) => { E.parar(uid); olvidarTransporte(uid); C.ponerCorreo(uid, null); return { ok: true }; },

  // ---------- un mensaje para varios lugares a la vez
  // Texto base con {lugar} donde va el nombre de cada club
  'POST /api/lote/base': async (req, url, uid) => {
    const b = await cuerpo(req);
    const c = C.cuenta(uid), idioma = idiomaMsg(b, c);
    const d = plantilla({ perfil: conEnlace(c), lugar: { nombre: '{lugar}' }, canal: 'correo', idioma });
    return { asunto: d.asunto, cuerpo: d.cuerpo, idioma };
  },
  // Crea un borrador por lugar (cada uno con su nombre) y, si el DJ lo aprobó, los pone en la cola de envío
  'POST /api/lote': async (req, url, uid) => {
    const b = await cuerpo(req);
    const c = C.cuenta(uid);
    const ids = [...new Set((Array.isArray(b.lugarIds) ? b.lugarIds : []).map(String))].slice(0, 100);
    if (!ids.length) throw new Fallo('Elige al menos un lugar.');
    const asunto = limpio(b.asunto, 200), texto = limpio(b.cuerpo, 5000);
    if (!asunto || !texto) throw new Fallo('Escribe el asunto y el mensaje.');
    if (b.enviar && b.aprobado !== true) throw new Fallo('Falta tu aprobación');
    if (b.enviar && !C.correoDe(uid)) throw new Fallo('Conecta tu correo en Perfil para enviar desde tu cuenta.');
    const yaEscritos = new Set(C.mensajes(uid).filter(m => m.canal === 'correo' && ['en_cola', 'enviado', 'respondio', 'fecha', 'no'].includes(m.estado)).map(m => m.para.toLowerCase()));
    const estados = C.estadosDe(uid), grupo = C.nuevoId('g'), creados = [], omitidos = [], vistos = new Set();
    for (const id of ids) {
      const l = M.detalle(id, c.perfil, uid);
      if (!l) { omitidos.push({ nombre: id, razon: 'ya no está en la base' }); continue; }
      const para = (l.contacto?.email || '').toLowerCase();
      if (!para) { omitidos.push({ nombre: l.nombre, razon: 'no tiene correo' }); continue; }
      if (vistos.has(para)) { omitidos.push({ nombre: l.nombre, razon: `mismo correo que otro de la lista (${para})` }); continue; }
      if (!b.repetir && (yaEscritos.has(para) || ['enviado', 'respondio', 'fecha', 'no'].includes(estados[id]))) { omitidos.push({ nombre: l.nombre, razon: 'ya le escribiste' }); continue; }
      vistos.add(para);
      const poner = (t) => t.replaceAll('{lugar}', l.nombre).replaceAll('{zona}', l.zona || String(c.perfil.ciudad || '').split(',')[0]);
      const m = { id: C.nuevoId('m'), lugarId: l.id, lugarNombre: l.nombre, canal: 'correo', para, asunto: poner(asunto), cuerpo: poner(texto),
        autor: 'lote', grupo, estado: 'borrador', creado: new Date().toISOString() };
      C.guardarMensaje(uid, m); creados.push(m);
    }
    let cola = null;
    if (b.enviar && creados.length) { try { cola = E.encolar(uid, creados.map(m => m.id)); } catch (e) { throw new Fallo(e.message); } }
    return { creados: creados.length, omitidos, cola, grupo, envios: E.estado(uid) };
  },
  'GET /api/envios': async (req, url, uid) => E.estado(uid),
  'POST /api/envios/parar': async (req, url, uid) => { E.parar(uid); return E.estado(uid); },
};

// Rutas con id: /api/mensajes/:id(/enviar|estado|borrar), /api/lugares/:id/estado
async function rutaConId(req, url, uid) {
  let m = url.pathname.match(/^\/api\/mensajes\/([\w-]+)(?:\/(enviar|estado|borrar))?$/);
  if (m && req.method === 'POST') {
    const [, id, accion] = m;
    const b = await cuerpo(req);
    const msg = C.mensaje(uid, id);
    if (!msg) throw new Fallo('Ese mensaje no existe', 404);
    if (!accion) {
      if (msg.estado !== 'borrador') throw new Fallo('Ese mensaje ya se envió');
      Object.assign(msg, { asunto: limpio(b.asunto, 200), cuerpo: limpio(b.cuerpo, 5000), para: limpio(b.para, 200), editado: true });
      return { mensaje: C.guardarMensaje(uid, msg) };
    }
    if (accion === 'borrar') {
      if (msg.estado !== 'borrador') throw new Fallo('Solo se borran borradores');
      C.borrarMensaje(uid, id);
      return { ok: true };
    }
    if (accion === 'enviar') {
      // Único punto que envía, y solo con el clic del DJ en "Aprobar y enviar"
      if (msg.estado !== 'borrador') throw new Fallo('Ese mensaje ya se envió');
      if (b.aprobado !== true) throw new Fallo('Falta tu aprobación');
      if (msg.canal === 'correo' && !b.manual) {
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(msg.para)) throw new Fallo('Escribe el correo del destinatario');
        if (!E.quedanHoy(uid)) throw new Fallo(`Ya enviaste ${E.MAX_DIA} correos hoy, el tope diario para cuidar tu cuenta. Sigue mañana.`);
        try { return { mensaje: await E.enviarUno(uid, msg) }; } catch (e) { throw new Fallo(e.message, 502); }
      }
      Object.assign(msg, { estado: 'enviado', enviado: new Date().toISOString(), via: 'manual' });
      C.guardarMensaje(uid, msg);
      if (B.lugar(msg.lugarId)) C.ponerEstado(uid, msg.lugarId, 'enviado');
      return { mensaje: msg };
    }
    if (accion === 'estado') {
      const estado = ['enviado', 'respondio', 'fecha', 'no'].includes(b.estado) ? b.estado : 'enviado';
      const antes = msg.estado;
      Object.assign(msg, { estado, nota: limpio(b.nota, 300) });
      C.guardarMensaje(uid, msg);
      if (B.lugar(msg.lugarId)) {
        C.ponerEstado(uid, msg.lugarId, estado);
        if (estado !== antes && ['respondio', 'fecha', 'no'].includes(estado)) M.aprenderDe(uid, msg.lugarId, estado); // aquí aprende
      }
      return { mensaje: msg };
    }
  }
  m = url.pathname.match(/^\/api\/lugares\/([\w-]+)\/estado$/);
  if (m && req.method === 'POST') {
    const b = await cuerpo(req);
    const l = B.lugar(m[1]);
    if (!l) throw new Fallo('Ese lugar ya no está en la base', 404);
    const estado = ['nuevo', 'descartado', 'enviado', 'respondio', 'fecha', 'no'].includes(b.estado) ? b.estado : 'nuevo';
    C.ponerEstado(uid, m[1], estado);
    if (estado === 'descartado') C.aprender(uid, [`tipo:${l.tipo}`], false, 0.3); // descartar también enseña, poco
    return { ok: true };
  }
  return null;
}

async function servirArchivo(res, file, cache = 'no-store') {
  try {
    const data = await readFile(file);
    res.writeHead(200, { 'content-type': tipos[extname(file)] || 'application/octet-stream', 'cache-control': cache, 'x-content-type-options': 'nosniff' });
    res.end(data);
  } catch { res.writeHead(404); res.end('No encontrado'); }
}

const port = +process.env.PORT || 4420;
createServer(async (req, res) => {
  recordarDireccion(req);
  const url = new URL(req.url, `http://${req.headers.host}`);
  const json = (status, data) => { res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(data)); };

  if (url.pathname.startsWith('/api/')) {
    try {
      // Lo que cambia algo debe venir de esta misma página (además de la cookie SameSite=Lax)
      const origen = req.headers.origin;
      if (req.method !== 'GET' && origen && origen !== 'null' && new URL(origen).host !== req.headers.host) throw new Fallo('Origen no permitido', 403);
      // Fotos de perfil (públicas: salen en el perfil de booking)
      const f = url.pathname.match(/^\/api\/foto\/([\w-]+\.(?:jpg|png|webp))$/);
      if (f && req.method === 'GET') return servirArchivo(res, join(DIR_FOTOS, f[1]), 'public, max-age=31536000, immutable');

      const uid = C.usuarioDeToken(leerCookie(req, 'yvm'));
      const clave = `${req.method} ${url.pathname}`;
      let out;
      if (publicas[clave]) out = await publicas[clave](req, url, uid, res);
      else {
        if (!uid) throw new Fallo('Entra a tu cuenta para seguir.', 401);
        out = privadas[clave] ? await privadas[clave](req, url, uid, res) : await rutaConId(req, url, uid);
      }
      if (out === null || out === undefined) return json(404, { error: 'Ruta no encontrada' });
      return json(200, out);
    } catch (e) {
      const freno = /Demasiados intentos/.test(e.message);
      if (!(e instanceof Fallo) && !freno) console.error(e);
      return json(e.status || (freno ? 429 : 500), { error: e instanceof Fallo || freno ? e.message : 'Algo falló en el servidor. Mira la consola.' });
    }
  }

  // Perfil público: /dj/<nombre>
  if (/^\/dj\/[\w-]+\/?$/.test(url.pathname)) return servirArchivo(res, join(raiz, 'dj.html'));

  let p = decodeURIComponent(url.pathname);
  if (p.endsWith('/')) p += 'index.html';
  if (privado.test(p)) { res.writeHead(404); return res.end('No encontrado'); }
  const file = normalize(join(raiz, p));
  if (!file.startsWith(raiz)) { res.writeHead(403); return res.end(); }
  return servirArchivo(res, file);
}).listen(port, async () => {
  console.log(`Your Virtual Manager en http://localhost:${port}  ·  IA: ${iaActiva() ? 'activa' : 'plantillas'}  ·  Google Maps: ${googleActivo() ? 'sí' : 'no'}  ·  Correo de la app (avisos): ${correoActivo() ? 'sí' : 'no'}`);
  E.recuperar();
  // Cuentas creadas antes de guardar el país: se vuelve a ubicar su ciudad (una por segundo, como pide Nominatim)
  for (const u of C.perfiles().filter(u => !u.perfil.geo?.pais)) {
    try { const geo = await geocodificar(u.perfil.ciudad); C.guardarPerfil(u.id, { ...C.cuenta(u.id).perfil, geo: { ...u.perfil.geo, pais: geo.pais } }); } catch {}
    await new Promise(r => setTimeout(r, 1100));
  }
  await M.migrar().catch(e => console.error('Migración:', e.message));
  M.despertar();
});
