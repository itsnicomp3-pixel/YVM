// El motor: trabaja solo, en segundo plano, mientras el servidor está prendido.
// 1. Barre el mapa (OpenStreetMap) en el rango del DJ.
// 2. Lanza consultas de nicho en Google Maps (si hay clave) y en la web con IA (si hay clave), eligiendo
//    las consultas que mejor rindieron antes y probando nuevas.
// 3. Lee la web de cada lugar para sacar correos, WhatsApp, redes y qué música programa.
// 4. Aprende de los resultados: qué rasgos tienen los lugares que responden y qué consultas los encontraron.
// Las APIs de pago tienen tope diario (GOOGLE_MAX_DIARIO, IA_MAX_DIARIO en .env).
import * as B from './base.mjs';
import { buscarLugares, geocodificar, distanciaKm, rumbo } from './lugares.mjs';
import { buscarGoogle, googleActivo, tipoGoogle } from './google.mjs';
import { leerSitio } from './sitio.mjs';
import { buscarEnWeb, iaActiva } from './ia.mjs';
import { consultasPara, escenasEnTexto, puntuar, rasgosDe, etiqueta } from './nichos.mjs';
import { leer } from './db.mjs';
import * as C from './cuentas.mjs';

const DIA = 86400e3;
const MAX_GOOGLE = () => +process.env.GOOGLE_MAX_DIARIO || 20;
const MAX_IA = () => +process.env.IA_MAX_DIARIO || 3;

export const estado = { activo: process.env.MOTOR !== 'apagado', tarea: '', mapa: '', ultimo: 0, vueltas: 0, esperaMapa: 0 };

// ---------- ingesta de cada fuente
function senalesDeTexto(id, texto, fuente) { for (const e of escenasEnTexto(texto)) B.guardarSenal(id, 'genero', e, fuente); }

export function ingerirOSM(lista) {
  let nuevos = 0;
  for (const l of lista) {
    const r = B.guardarLugar({ id: l.id, nombre: l.nombre, tipo: l.tipo, lat: l.lat, lon: l.lon, zona: l.zona, direccion: l.direccion,
      web: l.contacto.web, generos: l.generos, osm_id: l.id, enlace: l.mapa });
    if (r.nuevo) nuevos++;
    const c = l.contacto;
    if (c.email) B.guardarContacto(l.id, 'email', c.email, 'mapa', 0.8);
    if (c.telefono) B.guardarContacto(l.id, 'telefono', c.telefono, 'mapa', 0.7);
    if (c.instagram) B.guardarContacto(l.id, 'instagram', c.instagram, 'mapa', 0.8);
    if (c.facebook) B.guardarContacto(l.id, 'facebook', c.facebook, 'mapa', 0.7);
    senalesDeTexto(l.id, `${l.nombre} ${l.generos}`, 'mapa');
  }
  return nuevos;
}

export function ingerirGoogle(lista, consultaId) {
  let nuevos = 0, conContacto = 0;
  for (const g of lista) {
    if (!g.google_id || g.lat == null) continue;
    if (/banquete|recepciones|iglesia|parroquia|colegio|hotel\b/i.test(g.nombre)) continue;
    B.guardarGoogle(g);
    const ya = B.db.prepare('SELECT id FROM lugares WHERE google_id = ?').get(g.google_id)?.id || B.parecido(g.nombre, g.lat, g.lon);
    const id = ya || 'g-' + g.google_id;
    // Del lado nuestro solo queda el place ID y el tipo; nombre, dirección, teléfono y coordenadas viven en la caché de 30 días
    const r = B.guardarLugar({ id, tipo: tipoGoogle(g.tipos), google_id: g.google_id });
    if (ya && !B.lugar(ya).google_id) B.db.prepare('UPDATE lugares SET google_id = ? WHERE id = ?').run(g.google_id, ya);
    if (r.nuevo) nuevos++;
    if (g.web || g.telefono) conContacto++;
    senalesDeTexto(id, `${g.nombre} ${g.tipos}`, 'google');
    if (consultaId) B.guardarSenal(id, 'consulta', consultaId, 'google');
  }
  return { nuevos, conContacto };
}

export async function ingerirIA(resultados, consultaId, perfil) {
  let nuevos = 0, conContacto = 0;
  for (const r of resultados) {
    if (!r?.nombre) continue;
    let geo = null;
    try { geo = await geocodificar(r.ciudad || perfil.ciudad); } catch {}
    const tipo = ['club', 'bar', 'evento', 'colectivo', 'agencia', 'manager'].includes(r.tipo) ? r.tipo : 'evento';
    const ya = geo ? B.parecido(r.nombre, geo.lat, geo.lon) || buscarPorNombre(r.nombre) : buscarPorNombre(r.nombre);
    const id = ya || 'ia-' + B.normal(r.nombre).slice(0, 40) + '-' + Math.abs(hash(r.nombre + (r.ciudad || ''))).toString(36);
    const res = B.guardarLugar({ id, nombre: String(r.nombre).slice(0, 120), tipo, lat: geo?.lat, lon: geo?.lon, aprox: geo ? 1 : 0,
      zona: String(r.ciudad || '').slice(0, 80), web: /^https?:/.test(r.web || '') ? r.web : null, descripcion: String(r.descripcion || '').slice(0, 300),
      fecha: String(r.fecha || '').slice(0, 80), enlace: /^https?:/.test(r.fuente || '') ? r.fuente : null, generos: String(r.generos || '').slice(0, 120) });
    if (res.nuevo) nuevos++;
    if (r.email) B.guardarContacto(id, 'email', r.email, 'ia', 0.6);
    if (r.telefono) B.guardarContacto(id, 'telefono', r.telefono, 'ia', 0.5);
    if (r.instagram) B.guardarContacto(id, 'instagram', /^https?:/.test(r.instagram) ? r.instagram : 'https://instagram.com/' + r.instagram.replace(/^@/, ''), 'ia', 0.6);
    if (r.email || r.telefono || r.instagram) conContacto++;
    senalesDeTexto(id, `${r.nombre} ${r.generos || ''} ${r.descripcion || ''}`, 'ia');
    if (consultaId) B.guardarSenal(id, 'consulta', consultaId, 'ia');
  }
  return { nuevos, conContacto };
}
const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7);
function buscarPorNombre(nombre) {
  const n = B.normal(nombre); if (n.length < 4) return null;
  return B.db.prepare('SELECT id, nombre FROM lugares WHERE nombre IS NOT NULL').all().find(x => B.normal(x.nombre) === n)?.id || null;
}

// Lee la web del lugar y guarda lo que encuentre
export async function rastrear(id) {
  const l = B.lugar(id); if (!l) return null;
  const web = l.web || B.googleDe(l.google_id)?.web;
  B.marcar(id, 'rastreado');
  if (!web) return { sinWeb: true };
  const s = await leerSitio(web);
  if (s.error) { B.anotar('web', `No se pudo leer la web de ${nombreDe(l)}: ${s.error}`); return s; }
  s.emails.forEach((e, i) => B.guardarContacto(id, 'email', e, 'sitio', i === 0 ? 0.9 : 0.75));
  s.whatsapp.forEach(t => B.guardarContacto(id, 'whatsapp', t, 'sitio', 0.85));
  s.telefonos.forEach(t => B.guardarContacto(id, 'telefono', t, 'sitio', 0.75));
  for (const [k, v] of Object.entries(s.redes)) B.guardarContacto(id, k, v, 'sitio', 0.85);
  s.escenas.forEach(e => B.guardarSenal(id, 'genero', e, 'sitio'));
  if (s.descripcion && !l.descripcion) B.db.prepare('UPDATE lugares SET descripcion = ? WHERE id = ?').run(s.descripcion, id);
  const hall = [s.emails.length && `${s.emails.length} correo(s)`, s.whatsapp.length && 'WhatsApp', Object.keys(s.redes).length && Object.keys(s.redes).join(', '), s.escenas.length && `música: ${s.escenas.map(etiqueta).join(', ')}`].filter(Boolean);
  B.anotar('web', `Web de ${nombreDe(l)}: ${hall.length ? hall.join(' · ') : 'sin datos de contacto'}`);
  return s;
}

// Contacto con IA para un lugar concreto (botón del panel, o el motor con los mejores lugares sin contacto)
export async function contactoIA(id, perfil) {
  const l = B.lugar(id); if (!l) return null;
  B.marcar(id, 'buscado_ia'); B.gastar('ia');
  const [r] = await buscarEnWeb({ perfil: { ...perfil, lugarNombre: nombreDe(l), lugarZona: l.zona || B.googleDe(l.google_id)?.direccion }, centro: perfil.geo, km: 1, que: 'contacto' });
  if (!r) return null;
  if (r.email) B.guardarContacto(id, 'email', r.email, 'ia', 0.6);
  if (r.telefono) B.guardarContacto(id, 'telefono', r.telefono, 'ia', 0.5);
  if (r.instagram) B.guardarContacto(id, 'instagram', /^https?:/.test(r.instagram) ? r.instagram : 'https://instagram.com/' + r.instagram.replace(/^@/, ''), 'ia', 0.6);
  if (r.web && !l.web && /^https?:/.test(r.web)) B.db.prepare('UPDATE lugares SET web = ? WHERE id = ?').run(r.web, id);
  if (r.generos) senalesDeTexto(id, r.generos, 'ia');
  return r;
}

const nombreDe = (l) => l.nombre || B.googleDe(l.google_id)?.nombre || 'un lugar';

// ---------- el lugar tal como lo ve el panel
export function vista(l, ctx) {
  const g = B.googleDe(l.google_id);
  const nombre = l.nombre || g?.nombre;
  if (!nombre) return null;
  const lat = l.lat ?? g?.lat, lon = l.lon ?? g?.lon;
  const km = lat != null && ctx.centro ? Math.round(distanciaKm(ctx.centro, { lat, lon }) * 10) / 10 : null;
  const contactos = B.contactosDe(l.id);
  if (g?.telefono && !contactos.some(c => c.canal === 'telefono')) contactos.push({ canal: 'telefono', valor: g.telefono, fuente: 'google', confianza: 0.7 });
  const senales = B.senalesDe(l.id);
  const estadoDj = ctx.estados?.[l.id] || 'nuevo';
  const { puntaje, razones } = puntuar({ ...l, estado: estadoDj }, { perfil: ctx.perfil, km, rango: ctx.km, senales, contactos, google: g, pesos: ctx.pesos });
  const primero = (canal) => contactos.find(c => c.canal === canal)?.valor || '';
  const fuentes = [...new Set([l.osm_id && 'Mapa', l.google_id && 'Google', l.rastreado && contactos.some(c => c.fuente === 'sitio') && 'Su web', contactos.some(c => c.fuente === 'ia') || l.id.startsWith('ia-') ? 'IA' : null].filter(Boolean))];
  return {
    id: l.id, nombre, tipo: l.tipo, zona: l.zona || g?.direccion || '', direccion: l.direccion || g?.direccion || '',
    lat: lat ?? null, lon: lon ?? null, km, rumbo: lat != null && ctx.centro && !l.aprox ? Math.round(rumbo(ctx.centro, { lat, lon })) : null, aprox: !!l.aprox,
    generos: [...new Set(senales.filter(s => s.clave === 'genero').map(s => etiqueta(s.valor)))].join(', ') || l.generos || '',
    descripcion: l.descripcion || '', fecha: l.fecha || '', enlace: l.enlace && !l.osm_id ? l.enlace : '',
    mapa: g?.mapa || (l.osm_id ? l.enlace : ''), rating: g?.rating ?? null, resenas: g?.resenas ?? null,
    contacto: { email: primero('email'), telefono: primero('whatsapp') || primero('telefono'), instagram: primero('instagram'), web: l.web || g?.web || '',
      facebook: primero('facebook'), tiktok: primero('tiktok'), linktree: primero('linktree') },
    correos: contactos.filter(c => c.canal === 'email').map(c => ({ valor: c.valor, fuente: c.fuente })),
    estado: estadoDj, puntaje, razones, fuentes, rastreado: !!l.rastreado,
  };
}

// Lugares del rango para un DJ, con su estado y su aprendizaje propios
export function listar(perfil, km, uid) {
  const ctx = { perfil, km, centro: perfil.geo, pesos: C.pesosDe(uid), estados: C.estadosDe(uid) };
  const filas = B.enCaja(perfil.geo.lat, perfil.geo.lon, km);
  return filas.map(l => vista(l, ctx)).filter(v => v && (v.km == null || v.km <= km)).sort((a, b) => b.puntaje - a.puntaje || (a.km ?? 999) - (b.km ?? 999));
}
export function detalle(id, perfil, uid) {
  const l = B.lugar(id); if (!l) return null;
  return vista(l, { perfil, km: perfil.rango || 80, centro: perfil.geo, pesos: C.pesosDe(uid), estados: C.estadosDe(uid) });
}

// ---------- aprendizaje por resultados de los mensajes
export function aprenderDe(uid, lugarId, resultado, peso = 1) {
  const l = B.lugar(lugarId); if (!l) return;
  const senales = B.senalesDe(lugarId), contactos = B.contactosDe(lugarId);
  const bueno = resultado === 'respondio' || resultado === 'fecha';
  C.aprender(uid, rasgosDe(l, senales, contactos), bueno, resultado === 'fecha' ? 2 : peso);
  if (bueno) B.sumarRespuesta(senales.filter(s => s.clave === 'consulta').map(s => s.valor));
  B.anotar('aprendizaje', `${bueno ? 'Respuesta' : 'Sin interés'} de ${nombreDe(l)}: ajusté el puntaje de lugares parecidos`);
}

// ---------- el ciclo
function elegirConsulta(fuente, candidatas, diasEntre) {
  let mejor = null, nota = -1;
  for (const c of candidatas) {
    const s = B.consulta(fuente, c.texto, c.nicho);
    if (Date.now() - s.ultima < diasEntre * DIA) continue;
    const n = s.veces === 0 ? 10 + (c.nicho !== 'general' ? 2 : 0) : (s.con_contacto + 5 * s.respuestas + 0.5 * s.nuevos) / s.veces;
    if (n > nota) { nota = n; mejor = { ...c, id: s.id }; }
  }
  return mejor;
}

async function vuelta() {
  // Atiende a los DJs por turnos: cada vuelta trabaja para la ciudad y el rango de uno
  const djs = C.perfiles();
  if (!djs.length) return false;
  const dj = djs[estado.vueltas % djs.length];
  const { perfil } = dj;
  const rango = perfil.rango || 80;
  const g = perfil.geo;
  estado.vueltas++;

  // 1. El mapa abierto, en paralelo (los servidores públicos pueden tardar minutos): no frena lo demás
  if (!estado.mapa && Date.now() >= estado.esperaMapa) {
    const km = [...new Set([rango, Math.min(rango, 40)])].find(k => !B.cubierto(`osm:${g.lat.toFixed(2)},${g.lon.toFixed(2)}:${k}`, 3 * DIA));
    if (km) {
      estado.mapa = `Barriendo el mapa abierto a ${km} km`;
      buscarLugares(perfil.ciudad, km).then(({ lugares }) => {
        const nuevos = ingerirOSM(lugares);
        B.cubrir(`osm:${g.lat.toFixed(2)},${g.lon.toFixed(2)}:${km}`);
        B.anotar('mapa', `Mapa abierto a ${km} km: ${lugares.length} lugares (${nuevos} nuevos en la base)`);
      }).catch(e => {
        estado.esperaMapa = Date.now() + 5 * 60e3;
        B.anotar('error', `Mapa abierto: ${e.message} Lo intento otra vez en 5 minutos.`);
      }).finally(() => { estado.mapa = ''; despertar(); });
    }
  }

  // 2. Webs de los lugares: los mejores primero
  const pendientes = listar(perfil, rango, dj.id).filter(v => !v.rastreado && v.contacto.web).slice(0, 3);
  if (pendientes.length && estado.vueltas % 4 !== 0) {
    for (const v of pendientes) { estado.tarea = `Leyendo la web de ${v.nombre}`; await rastrear(v.id).catch(() => {}); }
    return true;
  }

  // 3. Google Maps con consultas de nicho
  if (googleActivo() && B.gastoHoy('google') < MAX_GOOGLE()) {
    const c = elegirConsulta('google', consultasPara(perfil).google, 7);
    if (c) {
      estado.tarea = `Google Maps: “${c.texto}”`;
      try {
        B.gastar('google');
        const res = await buscarGoogle({ texto: c.texto, tipo: c.tipo, centro: g, km: Math.min(rango, 150) });
        const r = ingerirGoogle(res, c.id);
        B.anotarConsulta(c.id, { encontrados: res.length, nuevos: r.nuevos, con_contacto: r.conContacto });
        B.anotar('google', `Google Maps “${c.texto}”: ${res.length} lugares, ${r.nuevos} nuevos`);
      } catch (e) { B.anotarConsulta(c.id, {}); B.anotar('error', e.message); }
      return true;
    }
  }

  // 4. Búsqueda web con IA (eventos, colectivos, agencias, clubes de nicho)
  if (iaActiva() && B.gastoHoy('ia') < MAX_IA()) {
    const c = elegirConsulta('ia', consultasPara(perfil).ia, 5);
    if (c) {
      estado.tarea = `Buscando en la web con IA: ${c.nicho}`;
      try {
        B.gastar('ia');
        const res = await buscarEnWeb({ perfil, centro: g, km: rango, que: c.que, texto: c.texto });
        const r = await ingerirIA(res, c.id, perfil);
        B.anotarConsulta(c.id, { encontrados: res.length, nuevos: r.nuevos, con_contacto: r.conContacto });
        B.anotar('ia', `Web con IA (${c.nicho}): ${res.length} resultados, ${r.nuevos} nuevos`);
      } catch (e) { B.anotarConsulta(c.id, {}); B.anotar('error', e.message); }
      return true;
    }
    // Contacto de los mejores lugares que siguen sin forma de escribirles
    const sin = listar(perfil, rango, dj.id).find(v => v.puntaje >= 40 && !v.contacto.email && !v.contacto.instagram && !B.lugar(v.id).buscado_ia && v.rastreado);
    if (sin) {
      estado.tarea = `Buscando el contacto de ${sin.nombre} con IA`;
      try { const r = await contactoIA(sin.id, perfil); B.anotar('ia', `Contacto de ${sin.nombre}: ${r?.email || r?.instagram || 'no apareció'}`); }
      catch (e) { B.anotar('error', e.message); }
      return true;
    }
  }

  // 5. Mantenimiento: caché de Google vencida y mensajes sin respuesta (cuentan como "no" suave)
  if (B.purgarGoogle()) B.anotar('google', 'Borré datos de Google con más de 30 días (sus condiciones).');
  let tocados = 0;
  for (const u of djs) {
    for (const m of C.mensajes(u.id)) {
      if (m.estado === 'enviado' && !m.sinRespuesta && Date.now() - Date.parse(m.enviado || m.creado) > 21 * DIA) {
        m.sinRespuesta = true; tocados++; C.guardarMensaje(u.id, m); aprenderDe(u.id, m.lugarId, 'no', 0.5);
      }
    }
  }
  if (pendientes.length) { for (const v of pendientes) await rastrear(v.id).catch(() => {}); return true; }
  return tocados > 0;
}

let temporizador = null, corriendo = false;
async function ciclo() {
  clearTimeout(temporizador);
  if (corriendo) return;
  if (!estado.activo) { estado.tarea = 'En pausa'; return; }
  corriendo = true;
  let trabajo = false;
  try { trabajo = await vuelta(); } catch (e) { B.anotar('error', e.message); }
  corriendo = false;
  estado.ultimo = Date.now();
  if (!trabajo) estado.tarea = estado.mapa ? estado.mapa + '…' : 'Al día. Vuelvo a revisar en unos minutos.';
  temporizador = setTimeout(ciclo, trabajo ? 3000 : 5 * 60e3);
}
export function despertar() { if (!corriendo) temporizador = setTimeout(ciclo, 200); }
export function pausar(activo) { estado.activo = activo; if (activo) despertar(); else { clearTimeout(temporizador); estado.tarea = 'En pausa'; } }
export const trabajando = () => corriendo;

export function resumenMotor() {
  return {
    activo: estado.activo, trabajando: corriendo || !!estado.mapa, tarea: [estado.tarea, estado.mapa && !estado.tarea.startsWith(estado.mapa) ? estado.mapa : ''].filter(Boolean).join(' · '), ultimo: estado.ultimo,
    base: B.resumen(),
    fuentes: { mapa: true, google: googleActivo(), ia: iaActiva(), webs: true },
    hoy: { google: B.gastoHoy('google'), googleMax: MAX_GOOGLE(), ia: B.gastoHoy('ia'), iaMax: MAX_IA() },
    consultas: B.mejoresConsultas(6).map(c => ({ fuente: c.fuente, texto: c.texto, veces: c.veces, nuevos: c.nuevos, conContacto: c.con_contacto, respuestas: c.respuestas })),
    bitacora: B.bitacora(10),
  };
}

// Trae a la base los lugares que vivían en el JSON de la versión anterior (con su estado)
export async function migrar() {
  // Las señales de música del mapa se recalculan en cada arranque (por si cambió el vocabulario de escenas)
  B.db.exec(`DELETE FROM senales WHERE fuente = 'mapa' AND clave = 'genero'`);
  for (const l of B.db.prepare('SELECT id, nombre, generos FROM lugares WHERE osm_id IS NOT NULL').all()) senalesDeTexto(l.id, `${l.nombre} ${l.generos || ''}`, 'mapa');
  const d = await leer();
  const viejos = Object.values(d.lugares || {});
  if (!viejos.length || B.resumen().lugares) return;
  for (const l of viejos) {
    if (l.fuente === 'osm') ingerirOSM([{ ...l, contacto: l.contacto || {} }]);
    else B.guardarLugar({ id: l.id, nombre: l.nombre, tipo: l.tipo, zona: l.zona, descripcion: l.descripcion, fecha: l.fecha, enlace: l.enlace, web: l.contacto?.web });
    if (l.estado && l.estado !== 'nuevo') B.ponerEstado(l.id, l.estado);
  }
  B.anotar('base', `Pasé ${viejos.length} lugares de la versión anterior a la base.`);
}
