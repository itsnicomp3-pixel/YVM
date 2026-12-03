// La base de lugares de la app (SQLite dentro de Node, archivo data/lugares.sqlite).
// Guarda cada club, bar, sala, evento o agencia que encuentran las fuentes (mapa, Google, webs, IA),
// sus contactos con la fuente de cada uno, las señales que dicen de qué música son,
// las consultas que se han hecho con su rendimiento y lo que la app aprendió de las respuestas.
import { mkdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

mkdirSync('data', { recursive: true });
export const db = new DatabaseSync('data/lugares.sqlite');
db.exec(`
PRAGMA journal_mode = WAL;
CREATE TABLE IF NOT EXISTS lugares (
  id TEXT PRIMARY KEY,            -- osm-node-123 | g-<placeId> | ia-xxx
  nombre TEXT, tipo TEXT,         -- club | bar | sala | evento | agencia | manager | colectivo
  lat REAL, lon REAL, aprox INTEGER DEFAULT 0,   -- aprox = ubicación de la ciudad, no del local
  zona TEXT, direccion TEXT, web TEXT, generos TEXT, descripcion TEXT, fecha TEXT, enlace TEXT,
  osm_id TEXT, google_id TEXT,
  estado TEXT DEFAULT 'nuevo',
  creado INTEGER, visto INTEGER,
  rastreado INTEGER DEFAULT 0,    -- última vez que se leyó su web
  buscado_ia INTEGER DEFAULT 0    -- última vez que la IA buscó su contacto
);
CREATE INDEX IF NOT EXISTS i_lugares_geo ON lugares(lat, lon);
CREATE UNIQUE INDEX IF NOT EXISTS i_lugares_google ON lugares(google_id) WHERE google_id IS NOT NULL;
CREATE TABLE IF NOT EXISTS contactos (
  lugar_id TEXT, canal TEXT, valor TEXT,   -- canal: email | telefono | whatsapp | instagram | facebook | tiktok | web | linktree | soundcloud | ra
  fuente TEXT, confianza REAL, creado INTEGER,
  PRIMARY KEY (lugar_id, canal, valor)
);
CREATE TABLE IF NOT EXISTS senales (
  lugar_id TEXT, clave TEXT, valor TEXT,   -- clave: genero | palabra | consulta | tipo_google
  fuente TEXT, creado INTEGER,
  PRIMARY KEY (lugar_id, clave, valor)
);
-- Datos de Google Maps: por sus condiciones solo el place ID se guarda para siempre;
-- lo demás vive aquí como caché y se borra a los 30 días (el motor lo renueva si hace falta).
CREATE TABLE IF NOT EXISTS google (
  google_id TEXT PRIMARY KEY, nombre TEXT, direccion TEXT, lat REAL, lon REAL, web TEXT, telefono TEXT,
  rating REAL, resenas INTEGER, mapa TEXT, negocio TEXT, tipos TEXT, guardado INTEGER
);
CREATE TABLE IF NOT EXISTS consultas (
  id TEXT PRIMARY KEY, fuente TEXT, texto TEXT, nicho TEXT,
  veces INTEGER DEFAULT 0, encontrados INTEGER DEFAULT 0, nuevos INTEGER DEFAULT 0,
  con_contacto INTEGER DEFAULT 0, respuestas INTEGER DEFAULT 0, ultima INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS pesos (clave TEXT PRIMARY KEY, buenos REAL DEFAULT 0, malos REAL DEFAULT 0);
CREATE TABLE IF NOT EXISTS gasto (dia TEXT, fuente TEXT, n INTEGER DEFAULT 0, PRIMARY KEY (dia, fuente));
CREATE TABLE IF NOT EXISTS cobertura (clave TEXT PRIMARY KEY, ts INTEGER);
CREATE TABLE IF NOT EXISTS bitacora (ts INTEGER, tipo TEXT, texto TEXT);
`);

const ahora = () => Date.now();
const q = (sql) => db.prepare(sql);

// ---------- lugares
const stLugar = q('SELECT * FROM lugares WHERE id = ?');
export const lugar = (id) => stLugar.get(id);

// Inserta o completa un lugar sin pisar lo que ya se sabía (solo llena campos vacíos).
const CAMPOS = ['nombre', 'tipo', 'lat', 'lon', 'aprox', 'zona', 'direccion', 'web', 'generos', 'descripcion', 'fecha', 'enlace', 'osm_id', 'google_id'];
export function guardarLugar(l) {
  const prev = stLugar.get(l.id);
  if (!prev) {
    const cols = ['id', ...CAMPOS.filter(c => l[c] != null && l[c] !== ''), 'creado', 'visto'];
    const vals = cols.map(c => c === 'creado' || c === 'visto' ? ahora() : l[c]);
    q(`INSERT INTO lugares (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`).run(...vals);
    return { nuevo: true };
  }
  const sets = [], vals = [];
  for (const c of CAMPOS) {
    if (l[c] == null || l[c] === '') continue;
    const vacio = prev[c] == null || prev[c] === '';
    const mejorUbicacion = (c === 'lat' || c === 'lon' || c === 'aprox') && prev.aprox && !l.aprox;
    if (vacio || mejorUbicacion) { sets.push(`${c} = ?`); vals.push(l[c]); }
  }
  sets.push('visto = ?'); vals.push(ahora());
  q(`UPDATE lugares SET ${sets.join(', ')} WHERE id = ?`).run(...vals, l.id);
  return { nuevo: false };
}

export const ponerEstado = (id, estado) => q('UPDATE lugares SET estado = ? WHERE id = ?').run(estado, id);
export const marcar = (id, campo) => q(`UPDATE lugares SET ${campo === 'rastreado' ? 'rastreado' : 'buscado_ia'} = ? WHERE id = ?`).run(ahora(), id);

// Busca un lugar parecido (mismo nombre normalizado a menos de 400 m) para no duplicar entre fuentes
export const normal = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/\b(discoteca|disco|club|bar|the|la|el|los|las)\b/g, '').replace(/[^a-z0-9]/g, '');
export function parecido(nombre, lat, lon) {
  const n = normal(nombre); if (!n || lat == null) return null;
  const d = 0.004;
  const cand = q('SELECT id, nombre, lat, lon FROM lugares WHERE lat BETWEEN ? AND ? AND lon BETWEEN ? AND ?').all(lat - d, lat + d, lon - d, lon + d);
  return cand.find(c => { const m = normal(c.nombre); return m && (m === n || (Math.min(m.length, n.length) >= 5 && (m.includes(n) || n.includes(m)))); })?.id || null;
}

// ---------- contactos y señales
const stContacto = q('INSERT INTO contactos (lugar_id, canal, valor, fuente, confianza, creado) VALUES (?,?,?,?,?,?) ON CONFLICT DO UPDATE SET confianza = MAX(confianza, excluded.confianza)');
export function guardarContacto(id, canal, valor, fuente, confianza = 0.7) {
  valor = String(valor || '').trim();
  if (!valor || valor.length > 300) return;
  if (canal === 'email') valor = valor.toLowerCase();
  stContacto.run(id, canal, valor, fuente, confianza, ahora());
}
export const contactosDe = (id) => q('SELECT canal, valor, fuente, confianza FROM contactos WHERE lugar_id = ? ORDER BY confianza DESC').all(id);

const stSenal = q('INSERT OR IGNORE INTO senales (lugar_id, clave, valor, fuente, creado) VALUES (?,?,?,?,?)');
export function guardarSenal(id, clave, valor, fuente) {
  valor = String(valor || '').trim().toLowerCase();
  if (valor) stSenal.run(id, clave, valor.slice(0, 80), fuente, ahora());
}
export const senalesDe = (id) => q('SELECT clave, valor, fuente FROM senales WHERE lugar_id = ?').all(id);

// ---------- caché de Google (30 días)
export function guardarGoogle(g) {
  q(`INSERT INTO google (google_id, nombre, direccion, lat, lon, web, telefono, rating, resenas, mapa, negocio, tipos, guardado)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(google_id) DO UPDATE SET nombre=excluded.nombre, direccion=excluded.direccion, lat=excluded.lat,
     lon=excluded.lon, web=excluded.web, telefono=excluded.telefono, rating=excluded.rating, resenas=excluded.resenas, mapa=excluded.mapa,
     negocio=excluded.negocio, tipos=excluded.tipos, guardado=excluded.guardado`)
    .run(g.google_id, g.nombre, g.direccion, g.lat, g.lon, g.web, g.telefono, g.rating, g.resenas, g.mapa, g.negocio, g.tipos, ahora());
}
export const googleDe = (gid) => gid ? q('SELECT * FROM google WHERE google_id = ?').get(gid) : null;
export const purgarGoogle = () => q('DELETE FROM google WHERE guardado < ?').run(ahora() - 30 * 86400e3).changes;

// ---------- consultas (qué búsquedas rinden)
export function consulta(fuente, texto, nicho) {
  const id = fuente + ':' + texto.toLowerCase();
  q('INSERT OR IGNORE INTO consultas (id, fuente, texto, nicho) VALUES (?,?,?,?)').run(id, fuente, texto, nicho || '');
  return q('SELECT * FROM consultas WHERE id = ?').get(id);
}
export function anotarConsulta(id, { encontrados = 0, nuevos = 0, con_contacto = 0 }) {
  q('UPDATE consultas SET veces = veces + 1, encontrados = encontrados + ?, nuevos = nuevos + ?, con_contacto = con_contacto + ?, ultima = ? WHERE id = ?')
    .run(encontrados, nuevos, con_contacto, ahora(), id);
}
export const consultas = (fuente) => q('SELECT * FROM consultas WHERE fuente = ?').all(fuente);
export const mejoresConsultas = (n = 8) => q('SELECT * FROM consultas WHERE veces > 0 ORDER BY (con_contacto + 3 * respuestas) * 1.0 / veces DESC, nuevos DESC LIMIT ?').all(n);

// ---------- aprendizaje: rasgos de los lugares que responden (o no)
export function aprender(rasgos, bueno, peso = 1) {
  const st = q(`INSERT INTO pesos (clave, buenos, malos) VALUES (?, ?, ?) ON CONFLICT(clave) DO UPDATE SET buenos = buenos + excluded.buenos, malos = malos + excluded.malos`);
  for (const r of rasgos) st.run(r, bueno ? peso : 0, bueno ? 0 : peso);
}
export const pesos = () => Object.fromEntries(q('SELECT clave, buenos, malos FROM pesos').all().map(p => [p.clave, p]));
export const sumarRespuesta = (ids) => { for (const id of ids) q('UPDATE consultas SET respuestas = respuestas + 1 WHERE id = ?').run(id); };

// ---------- gasto diario de APIs de pago
const hoy = () => new Date().toISOString().slice(0, 10);
export const gastoHoy = (fuente) => q('SELECT n FROM gasto WHERE dia = ? AND fuente = ?').get(hoy(), fuente)?.n || 0;
export const gastar = (fuente, n = 1) => q('INSERT INTO gasto (dia, fuente, n) VALUES (?,?,?) ON CONFLICT DO UPDATE SET n = n + excluded.n').run(hoy(), fuente, n);

// ---------- cobertura (qué zonas ya se barrieron y cuándo)
export const cubierto = (clave, ms) => (ahora() - (q('SELECT ts FROM cobertura WHERE clave = ?').get(clave)?.ts || 0)) < ms;
export const cubrir = (clave) => q('INSERT INTO cobertura (clave, ts) VALUES (?, ?) ON CONFLICT DO UPDATE SET ts = excluded.ts').run(clave, ahora());

// ---------- bitácora visible en el panel
export function anotar(tipo, texto) {
  q('INSERT INTO bitacora (ts, tipo, texto) VALUES (?,?,?)').run(ahora(), tipo, texto);
  q('DELETE FROM bitacora WHERE ts < ?').run(ahora() - 7 * 86400e3);
}
export const bitacora = (n = 12) => q('SELECT ts, tipo, texto FROM bitacora ORDER BY ts DESC LIMIT ?').all(n);

// ---------- consultas para el panel y el motor
export function enCaja(lat, lon, km) {
  const dLat = km / 111.32, dLon = km / (111.32 * Math.max(0.2, Math.cos(lat * Math.PI / 180)));
  return q(`SELECT l.*, g.lat AS glat, g.lon AS glon FROM lugares l LEFT JOIN google g ON g.google_id = l.google_id
            WHERE COALESCE(l.lat, g.lat) BETWEEN ? AND ? AND COALESCE(l.lon, g.lon) BETWEEN ? AND ?`)
    .all(lat - dLat, lat + dLat, lon - dLon, lon + dLon);
}
export function resumen() {
  const n = (sql) => q(sql).get().n;
  return {
    lugares: n('SELECT COUNT(*) n FROM lugares'),
    conContacto: n(`SELECT COUNT(DISTINCT lugar_id) n FROM contactos WHERE canal IN ('email','telefono','whatsapp','instagram')`),
    conCorreo: n(`SELECT COUNT(DISTINCT lugar_id) n FROM contactos WHERE canal = 'email'`),
    webs: n('SELECT COUNT(*) n FROM lugares WHERE web IS NOT NULL OR google_id IS NOT NULL'),
    rastreados: n('SELECT COUNT(*) n FROM lugares WHERE rastreado > 0'),
    consultas: n('SELECT COUNT(*) n FROM consultas WHERE veces > 0'),
    aprendido: n('SELECT COUNT(*) n FROM pesos'),
  };
}
