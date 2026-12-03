// Búsqueda real de lugares con datos abiertos de OpenStreetMap:
// Nominatim convierte la ciudad en coordenadas y Overpass trae discotecas, bares y salas dentro del radio.
// Ambos servicios son gratuitos y piden un uso moderado (una consulta a la vez, con caché).

const UA = 'YourVirtualManager/0.1 (app local de booking para DJs)';
const SERVIDORES = (process.env.OVERPASS_URL || 'https://overpass-api.de/api/interpreter,https://overpass.private.coffee/api/interpreter,https://overpass.kumi.systems/api/interpreter').split(',');
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const cacheGeo = new Map();
// Las búsquedas que funcionaron se guardan en disco 24 h: los servidores públicos fallan a ratos
const ARCHIVO_CACHE = new URL('../data/cache-lugares.json', import.meta.url);
const cacheBusca = new Map((() => { try { return Object.entries(JSON.parse(readFileSync(ARCHIVO_CACHE, 'utf8'))); } catch { return []; } })());
function guardarCache() {
  try { mkdirSync(new URL('../data/', import.meta.url), { recursive: true }); writeFileSync(ARCHIVO_CACHE, JSON.stringify(Object.fromEntries(cacheBusca))); } catch {}
}

export async function geocodificar(ciudad) {
  const k = ciudad.trim().toLowerCase();
  if (cacheGeo.has(k)) return cacheGeo.get(k);
  const url = 'https://nominatim.openstreetmap.org/search?' + new URLSearchParams({ q: ciudad, format: 'json', limit: '1', addressdetails: '1', 'accept-language': 'es' });
  const r = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!r.ok) throw new Error(`No se pudo ubicar la ciudad (Nominatim ${r.status})`);
  const [hit] = await r.json();
  if (!hit) throw new Error(`No encontré la ciudad "${ciudad}". Prueba con "Ciudad, País".`);
  const geo = { lat: +hit.lat, lon: +hit.lon, nombre: hit.display_name.split(',').slice(0, 3).join(',').trim(), pais: (hit.address?.country_code || '').toLowerCase() };
  cacheGeo.set(k, geo);
  return geo;
}

export function distanciaKm(a, b) {
  const R = 6371, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function rumbo(a, b) {
  const rad = Math.PI / 180;
  const y = Math.sin((b.lon - a.lon) * rad) * Math.cos(b.lat * rad);
  const x = Math.cos(a.lat * rad) * Math.sin(b.lat * rad) - Math.sin(a.lat * rad) * Math.cos(b.lat * rad) * Math.cos((b.lon - a.lon) * rad);
  return (Math.atan2(y, x) / rad + 360) % 360;
}

// Qué se busca según el radio: los bares solo cerca (son muchísimos); discotecas y salas en todo el rango.
// Se consulta un recuadro (indexado, mucho más rápido que un radio grande) y luego se filtra por distancia.
function caja(c, km) {
  const dLat = km / 111.32, dLon = km / (111.32 * Math.max(0.2, Math.cos(c.lat * Math.PI / 180)));
  return [c.lat - dLat, c.lon - dLon, c.lat + dLat, c.lon + dLon].map(n => n.toFixed(4)).join(',');
}
function consulta(c, km) {
  // Rango grande: solo discotecas y salas de música (los bares y salones de eventos saturan los servidores)
  if (km > 100) return `[out:json][timeout:90][bbox:${caja(c, km)}];
nwr[amenity~"^(nightclub|music_venue)$"][name];
out center tags 500;`;
  const cerca = Math.min(km, 40);
  return `[out:json][timeout:90][bbox:${caja(c, km)}];
(
  nwr[amenity~"^(nightclub|music_venue|events_venue)$"][name];
);
out center tags 600;
(
  nwr[amenity~"^(bar|pub)$"][name][~"^(contact:)?(email|website|instagram|phone)$"~"."](${caja(c, cerca)});
);
out center tags 300;`;
}

const tipoDe = (t) => t.amenity === 'nightclub' ? 'club'
  : (t.amenity === 'events_venue' || t.amenity === 'music_venue') ? 'sala'
  : (t.amenity === 'bar' || t.amenity === 'pub') ? 'bar' : 'club';

function contacto(t) {
  const g = (...ks) => ks.map(k => t[k]).find(Boolean) || '';
  let ig = g('contact:instagram', 'instagram');
  if (ig && !/^https?:/.test(ig)) ig = 'https://instagram.com/' + ig.replace(/^@/, '');
  let web = g('website', 'contact:website', 'url');
  if (web && !/^https?:/.test(web)) web = 'https://' + web;
  return {
    email: g('email', 'contact:email').split(/[;,]/)[0].trim(),
    telefono: g('phone', 'contact:phone', 'contact:mobile', 'contact:whatsapp').split(/[;,]/)[0].trim(),
    web, instagram: ig,
    facebook: g('contact:facebook', 'facebook'),
  };
}

export async function buscarLugares(ciudad, km) {
  km = Math.max(1, Math.min(700, Number(km) || 50));
  const centro = await geocodificar(ciudad);
  const k = `${centro.lat.toFixed(3)},${centro.lon.toFixed(3)},${km}`;
  const hit = cacheBusca.get(k);
  if (hit && Date.now() - hit.t < 24 * 3600e3) return { centro, km, lugares: hit.lugares };

  // Varios servidores públicos de Overpass: si uno está ocupado, se prueba el siguiente
  let data = null, ultimo = '';
  // El primero es el más rápido pero a veces responde 502 por carga: se le da una segunda oportunidad al final
  const intentos = [...SERVIDORES, SERVIDORES[0]];
  for (const [i, srv] of intentos.entries()) {
    if (i === intentos.length - 1) await new Promise(r => setTimeout(r, 3000));
    try {
      const r = await fetch(srv, { method: 'POST', headers: { 'User-Agent': UA, 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'data=' + encodeURIComponent(consulta(centro, km)), signal: AbortSignal.timeout(75000) });
      if (r.status === 400) throw new Error('La consulta al mapa es inválida (Overpass 400)');
      if (!r.ok) { ultimo = `${new URL(srv).host} ${r.status}`; continue; }
      data = await r.json();
      break;
    } catch (e) {
      if (/inválida/.test(e.message)) throw e;
      ultimo = `${new URL(srv).host}: ${e.name === 'TimeoutError' ? 'tardó demasiado' : e.message}`;
    }
  }
  if (!data) throw new Error(`Los servidores de mapas están ocupados (${ultimo}). Espera un minuto y vuelve a buscar, o baja el rango.`);

  const vistos = new Set();
  const lugares = [];
  for (const el of data.elements || []) {
    const t = el.tags || {};
    if (!t.name) continue;
    const pos = el.type === 'node' ? { lat: el.lat, lon: el.lon } : el.center;
    if (!pos) continue;
    const clave = t.name.toLowerCase() + '|' + pos.lat.toFixed(3);
    if (vistos.has(clave)) continue;
    if (distanciaKm(centro, pos) > km) continue; // el recuadro es más grande que el círculo
    if (/banquete|recepciones|iglesia|parroquia|colegio/i.test(t.name)) continue; // salones que no contratan DJs de club
    vistos.add(clave);
    const zona = t['addr:suburb'] || t['addr:neighbourhood'] || t['addr:city'] || t['is_in:city'] || '';
    lugares.push({
      id: `osm-${el.type}-${el.id}`,
      fuente: 'osm',
      nombre: t.name,
      tipo: tipoDe(t),
      zona,
      direccion: [t['addr:street'], zona].filter(Boolean).join(', '),
      km: Math.round(distanciaKm(centro, pos) * 10) / 10,
      rumbo: Math.round(rumbo(centro, pos)),
      lat: pos.lat, lon: pos.lon,
      generos: t['music:genre'] || t.music || '',
      contacto: contacto(t),
      mapa: `https://www.openstreetmap.org/${el.type}/${el.id}`,
    });
  }
  lugares.sort((a, b) => a.km - b.km);
  cacheBusca.set(k, { t: Date.now(), lugares });
  guardarCache();
  return { centro, km, lugares };
}
