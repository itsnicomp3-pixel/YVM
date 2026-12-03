// Cuentas de DJ: cada DJ entra con su correo y contraseña y tiene su propio perfil, foto, redes, mensajes,
// estados de los lugares y lo que la app aprendió de sus respuestas. La base de lugares es compartida.
// Contraseñas con scrypt (sal propia por cuenta). Sesiones con un token aleatorio en una cookie HttpOnly;
// en la base solo se guarda el hash del token.
import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { db } from './base.mjs';

db.exec(`
CREATE TABLE IF NOT EXISTS usuarios (
  id TEXT PRIMARY KEY, correo TEXT UNIQUE, hash TEXT, slug TEXT UNIQUE,
  perfil TEXT DEFAULT '{}', foto TEXT, creado INTEGER, entro INTEGER
);
CREATE TABLE IF NOT EXISTS sesiones (token TEXT PRIMARY KEY, usuario_id TEXT, expira INTEGER);
CREATE TABLE IF NOT EXISTS restablecer (token TEXT PRIMARY KEY, usuario_id TEXT, expira INTEGER);
CREATE TABLE IF NOT EXISTS mensajes (id TEXT PRIMARY KEY, usuario_id TEXT, datos TEXT, creado INTEGER);
CREATE INDEX IF NOT EXISTS i_mensajes_u ON mensajes(usuario_id, creado);
CREATE TABLE IF NOT EXISTS estados (usuario_id TEXT, lugar_id TEXT, estado TEXT, PRIMARY KEY (usuario_id, lugar_id));
CREATE TABLE IF NOT EXISTS pesos_dj (usuario_id TEXT, clave TEXT, buenos REAL DEFAULT 0, malos REAL DEFAULT 0, PRIMARY KEY (usuario_id, clave));
`);

const q = (sql) => db.prepare(sql);
const DIAS_SESION = 30;
export const nuevoId = (p = '') => p + Date.now().toString(36) + randomBytes(4).toString('hex');
const sha = (t) => createHash('sha256').update(t).digest('hex');

// ---------- contraseñas
function hashClave(clave) {
  const sal = randomBytes(16);
  return `scrypt$${sal.toString('hex')}$${scryptSync(clave, sal, 64).toString('hex')}`;
}
function claveOk(clave, guardado) {
  const [, sal, h] = String(guardado || '').split('$');
  if (!sal || !h) return false;
  const a = scryptSync(clave, Buffer.from(sal, 'hex'), 64), b = Buffer.from(h, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}

// Dirección corta y legible del perfil público: /dj/dj-sora
function slugLibre(nombre) {
  const base = String(nombre || 'dj').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'dj';
  let s = base, n = 1;
  while (q('SELECT 1 FROM usuarios WHERE slug = ?').get(s)) s = `${base}-${++n}`;
  return s;
}

// ---------- registro, entrada, sesión
export function registrar({ correo, clave, perfil }) {
  correo = String(correo || '').trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo)) throw new Error('Escribe un correo válido.');
  if (String(clave || '').length < 8) throw new Error('La contraseña debe tener al menos 8 caracteres.');
  if (q('SELECT 1 FROM usuarios WHERE correo = ?').get(correo)) throw new Error('Ya hay una cuenta con ese correo. Entra con tu contraseña.');
  const id = nuevoId('u');
  q('INSERT INTO usuarios (id, correo, hash, slug, perfil, creado, entro) VALUES (?,?,?,?,?,?,?)')
    .run(id, correo, hashClave(clave), slugLibre(perfil?.nombre), JSON.stringify({ correo, ...perfil }), Date.now(), Date.now());
  return id;
}

export function entrar({ correo, clave }) {
  const u = q('SELECT id, hash FROM usuarios WHERE correo = ?').get(String(correo || '').trim().toLowerCase());
  // Mismo trabajo exista o no la cuenta, para no delatar qué correos están registrados
  const ok = claveOk(String(clave || ''), u?.hash || 'scrypt$00$00');
  if (!u || !ok) throw new Error('Correo o contraseña incorrectos.');
  q('UPDATE usuarios SET entro = ? WHERE id = ?').run(Date.now(), u.id);
  return u.id;
}

export function cambiarClave(uid, nueva) {
  if (String(nueva || '').length < 8) throw new Error('La nueva contraseña debe tener al menos 8 caracteres.');
  q('UPDATE usuarios SET hash = ? WHERE id = ?').run(hashClave(nueva), uid);
}

export function abrirSesion(usuarioId) {
  const token = randomBytes(32).toString('base64url');
  q('INSERT INTO sesiones (token, usuario_id, expira) VALUES (?,?,?)').run(sha(token), usuarioId, Date.now() + DIAS_SESION * 86400e3);
  q('DELETE FROM sesiones WHERE expira < ?').run(Date.now());
  return { token, maxAge: DIAS_SESION * 86400 };
}
export function usuarioDeToken(token) {
  if (!token) return null;
  const s = q('SELECT usuario_id, expira FROM sesiones WHERE token = ?').get(sha(token));
  if (!s || s.expira < Date.now()) return null;
  return s.usuario_id;
}
export const cerrarSesion = (token) => token && q('DELETE FROM sesiones WHERE token = ?').run(sha(token));

// ---------- olvidé mi contraseña: enlace de un solo uso que vence en 1 hora (en la base solo va su hash)
const MIN_ENLACE = 60;
export function pedirRestablecer(correo) {
  const u = q('SELECT id FROM usuarios WHERE correo = ?').get(String(correo || '').trim().toLowerCase());
  if (!u) return null;
  q('DELETE FROM restablecer WHERE usuario_id = ? OR expira < ?').run(u.id, Date.now());
  const token = randomBytes(32).toString('base64url');
  q('INSERT INTO restablecer (token, usuario_id, expira) VALUES (?,?,?)').run(sha(token), u.id, Date.now() + MIN_ENLACE * 60e3);
  return { token, minutos: MIN_ENLACE };
}
export function enlaceValido(token) {
  const r = token && q('SELECT usuario_id, expira FROM restablecer WHERE token = ?').get(sha(String(token)));
  return r && r.expira > Date.now() ? r.usuario_id : null;
}
export function usarRestablecer(token, nueva) {
  const uid = enlaceValido(token);
  if (!uid) throw new Error('Este enlace ya se usó o venció. Pide uno nuevo.');
  cambiarClave(uid, nueva);
  q('DELETE FROM restablecer WHERE usuario_id = ?').run(uid);
  q('DELETE FROM sesiones WHERE usuario_id = ?').run(uid); // cierra la sesión en todos los aparatos
  return uid;
}

// Freno a los intentos de adivinar contraseñas: 8 intentos fallidos cada 15 minutos por IP y por correo
const intentos = new Map();
export function frenar(clave) {
  const ahora = Date.now(), lista = (intentos.get(clave) || []).filter(t => ahora - t < 15 * 60e3);
  intentos.set(clave, lista);
  if (lista.length >= 8) throw new Error('Demasiados intentos. Espera 15 minutos y vuelve a probar.');
  return () => { lista.push(ahora); };
}

// ---------- perfil
export function cuenta(id) {
  const u = q('SELECT id, correo, slug, perfil, foto, creado FROM usuarios WHERE id = ?').get(id);
  if (!u) return null;
  return { id: u.id, correo: u.correo, slug: u.slug, foto: u.foto, perfil: JSON.parse(u.perfil || '{}') };
}
export const porSlug = (slug) => { const u = q('SELECT id FROM usuarios WHERE slug = ?').get(String(slug || '')); return u ? cuenta(u.id) : null; };
export function guardarPerfil(id, perfil) {
  q('UPDATE usuarios SET perfil = ? WHERE id = ?').run(JSON.stringify(perfil), id);
  return cuenta(id);
}
export const ponerFoto = (id, archivo) => q('UPDATE usuarios SET foto = ? WHERE id = ?').run(archivo, id);
export function perfiles() { // los que el motor atiende: cuentas con ciudad ubicada
  return q('SELECT id, perfil FROM usuarios').all().map(u => ({ id: u.id, perfil: JSON.parse(u.perfil || '{}') })).filter(u => u.perfil.geo);
}
export const hayCuentas = () => Boolean(q('SELECT 1 FROM usuarios LIMIT 1').get());

// ---------- mensajes
export const mensajes = (uid) => q('SELECT datos FROM mensajes WHERE usuario_id = ? ORDER BY creado').all(uid).map(m => JSON.parse(m.datos));
export function mensaje(uid, id) { const m = q('SELECT datos FROM mensajes WHERE usuario_id = ? AND id = ?').get(uid, id); return m ? JSON.parse(m.datos) : null; }
export function guardarMensaje(uid, m) {
  q('INSERT INTO mensajes (id, usuario_id, datos, creado) VALUES (?,?,?,?) ON CONFLICT(id) DO UPDATE SET datos = excluded.datos')
    .run(m.id, uid, JSON.stringify(m), Date.parse(m.creado) || Date.now());
  return m;
}
export const borrarMensaje = (uid, id) => q('DELETE FROM mensajes WHERE usuario_id = ? AND id = ?').run(uid, id);
// Mensajes que quedaron en cola si el servidor se apagó a mitad de un envío
export const mensajesEnCola = () => q(`SELECT usuario_id, datos FROM mensajes WHERE datos LIKE '%"estado":"en_cola"%'`).all()
  .map(r => ({ uid: r.usuario_id, m: JSON.parse(r.datos) }));

// ---------- el correo propio del DJ para enviar (la contraseña llega ya cifrada desde correo.mjs)
try { db.exec('ALTER TABLE usuarios ADD COLUMN smtp TEXT'); } catch {} // ya existe
export function correoDe(uid) {
  const r = q('SELECT smtp FROM usuarios WHERE id = ?').get(uid);
  return r?.smtp ? JSON.parse(r.smtp) : null;
}
export const ponerCorreo = (uid, cfg) => q('UPDATE usuarios SET smtp = ? WHERE id = ?').run(cfg ? JSON.stringify(cfg) : null, uid);

// ---------- estado de cada lugar para este DJ
export const estadosDe = (uid) => Object.fromEntries(q('SELECT lugar_id, estado FROM estados WHERE usuario_id = ?').all(uid).map(e => [e.lugar_id, e.estado]));
export const ponerEstado = (uid, lugarId, estado) => q('INSERT INTO estados (usuario_id, lugar_id, estado) VALUES (?,?,?) ON CONFLICT DO UPDATE SET estado = excluded.estado').run(uid, lugarId, estado);

// ---------- lo aprendido por DJ (cada uno tiene su música y su suerte con cada tipo de lugar)
export const pesosDe = (uid) => Object.fromEntries(q('SELECT clave, buenos, malos FROM pesos_dj WHERE usuario_id = ?').all(uid).map(p => [p.clave, p]));
export function aprender(uid, rasgos, bueno, peso = 1) {
  const st = q('INSERT INTO pesos_dj (usuario_id, clave, buenos, malos) VALUES (?,?,?,?) ON CONFLICT DO UPDATE SET buenos = buenos + excluded.buenos, malos = malos + excluded.malos');
  for (const r of rasgos) st.run(uid, r, bueno ? peso : 0, bueno ? 0 : peso);
}

// La versión anterior era de un solo DJ (data/db.json). La primera cuenta que se crea hereda ese perfil,
// sus mensajes y los estados de los lugares, para no perder nada.
export function heredarDatosViejos(uid, viejo, estadosViejos) {
  if (!viejo) return false;
  const c = cuenta(uid);
  if (viejo.perfil) guardarPerfil(uid, { ...viejo.perfil, ...Object.fromEntries(Object.entries(c.perfil).filter(([, v]) => v)) });
  for (const m of viejo.mensajes || []) guardarMensaje(uid, m);
  for (const [lugar, estado] of Object.entries(estadosViejos || {})) if (estado && estado !== 'nuevo') ponerEstado(uid, lugar, estado);
  return true;
}
