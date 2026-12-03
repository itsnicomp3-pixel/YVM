// Los nichos del artista: qué palabras buscar según sus géneros, qué consultas mandar a cada fuente
// y cómo puntuar cada lugar para ese DJ (con lo que la app ha aprendido de las respuestas).

// Palabras que delatan cada escena en nombres, webs, reseñas y perfiles
const ESCENAS = {
  techno: ['techno', 'underground', 'rave', 'warehouse', 'minimal', 'industrial', 'hard techno', 'electrónica', 'electronica', 'electronic'],
  house: ['house', 'deep house', 'tech house', 'afro house', 'nu disco', 'disco music', 'italo disco', 'electrónica', 'electronica', 'electronic'],
  melodic: ['melodic', 'melódico', 'progressive', 'progresivo', 'organic house', 'afterlife'],
  trance: ['trance', 'psytrance', 'psy', 'goa'],
  dnb: ['drum and bass', 'drum & bass', 'dnb', 'jungle', 'bass music', 'dubstep'],
  afro: ['afro', 'afrohouse', 'afro house', 'amapiano', 'afrobeat'],
  urbano: ['reggaeton', 'reguetón', 'urbano', 'perreo', 'dembow', 'trap latino', 'latino'],
  hiphop: ['hip hop', 'hip-hop', 'rap', 'trap', 'r&b', 'rnb'],
  crossover: ['crossover', 'comercial', 'hora loca', 'pop', 'todo tipo de música', 'variada'],
  tropical: ['salsa', 'tropical', 'merengue', 'bachata', 'son cubano', 'cumbia'],
  regional: ['vallenato', 'popular', 'despecho', 'ranchera', 'carrilera', 'banda'],
  rock: ['rock', 'indie', 'alternativo', 'punk', 'metal'],
  jazz: ['jazz', 'soul', 'funk', 'lounge', 'chill'],
};
// Escenas vecinas: un lugar de house suele aceptar techno melódico, etc.
const VECINAS = { techno: ['house', 'melodic'], house: ['techno', 'melodic', 'afro'], melodic: ['house', 'techno'], afro: ['house'],
  urbano: ['crossover', 'hiphop'], hiphop: ['urbano'], crossover: ['urbano', 'tropical', 'hiphop'], tropical: ['crossover'], dnb: ['techno'], trance: ['techno', 'melodic'] };

// Qué tipo de lugar busca cada escena (la palabra que se usa en Google)
const LUGAR_ESCENA = { techno: 'club de techno', house: 'club de house', melodic: 'club de música electrónica', trance: 'fiesta trance',
  dnb: 'fiesta drum and bass', afro: 'fiesta afro house', urbano: 'discoteca reggaeton', hiphop: 'bar hip hop', crossover: 'discoteca crossover',
  tropical: 'salsateca', regional: 'bar de música popular', rock: 'bar de rock', jazz: 'bar de jazz' };

// Cómo se llama cada escena en pantalla
const ETIQUETA = { melodic: 'melódico', dnb: 'drum and bass', afro: 'afro house', hiphop: 'hip hop', tropical: 'salsa y tropical', regional: 'música popular', jazz: 'jazz y soul', urbano: 'urbano' };
export const etiqueta = (e) => ETIQUETA[e] || e;

const sinTilde = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// Las escenas del artista según lo que escribió en "géneros" (y en su bio)
export function escenasDe(perfil) {
  const texto = sinTilde(`${perfil?.generos || ''} ${perfil?.bio || ''}`);
  const propias = Object.keys(ESCENAS).filter(e => ESCENAS[e].some(p => texto.includes(sinTilde(p))) || texto.includes(e));
  const vecinas = [...new Set(propias.flatMap(e => VECINAS[e] || []))].filter(e => !propias.includes(e));
  return { propias: propias.length ? propias : ['crossover'], vecinas };
}

// Encuentra escenas en un texto cualquiera (web del lugar, nombre, tipos de Google)
export function escenasEnTexto(texto) {
  const t = ' ' + sinTilde(texto).replace(/[^a-z0-9&]+/g, ' ') + ' ';
  const hall = new Set();
  for (const [e, palabras] of Object.entries(ESCENAS)) {
    for (const p of palabras) { const w = sinTilde(p).replace(/[^a-z0-9&]+/g, ' ').trim(); if (w.length > 2 && t.includes(' ' + w + ' ')) { hall.add(e); break; } }
  }
  return [...hall];
}

// Consultas candidatas para cada fuente. El motor elige entre estas según lo que rindieron antes.
export function consultasPara(perfil) {
  const ciudad = String(perfil.ciudad || '').split(',')[0].trim();
  const { propias, vecinas } = escenasDe(perfil);
  const google = [
    { texto: `discoteca ${ciudad}`, nicho: 'general', tipo: 'night_club' },
    { texto: `bar con DJ ${ciudad}`, nicho: 'general' },
    { texto: `rooftop bar ${ciudad}`, nicho: 'general' },
    { texto: `after party ${ciudad}`, nicho: 'general' },
    ...propias.map(e => ({ texto: `${LUGAR_ESCENA[e]} ${ciudad}`, nicho: e })),
    ...propias.map(e => ({ texto: `${ESCENAS[e][0]} ${ciudad}`, nicho: e, tipo: 'night_club' })),
    ...vecinas.map(e => ({ texto: `${LUGAR_ESCENA[e]} ${ciudad}`, nicho: e })),
  ];
  const generos = perfil.generos || propias.join(', ');
  const ia = [
    { texto: `clubes y bares que programan DJs de ${generos} en ${ciudad} y alrededores, con su contacto de booking`, nicho: 'lugares', que: 'lugares' },
    { texto: `fiestas, eventos y festivales de ${generos} cerca de ${ciudad} en los próximos 3 meses y quién los organiza`, nicho: 'eventos', que: 'eventos' },
    { texto: `colectivos, promotoras y productoras de fiestas de ${generos} en ${ciudad}, con Instagram y correo de booking`, nicho: 'colectivos', que: 'agencias' },
    { texto: `agencias de booking y mánagers de DJs de ${generos} en ${ciudad} o el país`, nicho: 'agencias', que: 'agencias' },
  ];
  return { google: dedupe(google), ia };
}
const dedupe = (xs) => [...new Map(xs.map(x => [x.texto.toLowerCase(), x])).values()];

// Rasgos de un lugar: lo que el aprendizaje usa para generalizar ("los clubs de techno con web me responden")
export function rasgosDe(l, senales = [], contactos = []) {
  const r = new Set([`tipo:${l.tipo}`]);
  for (const s of senales) if (s.clave === 'genero') r.add(`escena:${s.valor}`);
  for (const s of senales) if (s.clave === 'consulta') r.add(`consulta:${s.valor}`);
  const canales = new Set(contactos.map(c => c.canal));
  if (canales.has('email')) r.add('tiene:email');
  if (canales.has('instagram')) r.add('tiene:instagram');
  if (canales.has('telefono') || canales.has('whatsapp')) r.add('tiene:telefono');
  if (l.google_id) r.add('fuente:google');
  if (l.osm_id) r.add('fuente:mapa');
  return [...r];
}

const BASE_TIPO = { club: 30, sala: 14, bar: 16, evento: 26, colectivo: 24, agencia: 20, manager: 20 };

// Puntaje 0-100 para este artista y las razones que se muestran en el panel
export function puntuar(l, { perfil, km, rango, senales, contactos, google, pesos }) {
  const razones = [];
  let p = BASE_TIPO[l.tipo] ?? 15;
  const { propias, vecinas } = escenasDe(perfil);
  const escenas = [...new Set(senales.filter(s => s.clave === 'genero').map(s => s.valor))];
  const propiasHall = escenas.filter(e => propias.includes(e));
  const vecinasHall = escenas.filter(e => vecinas.includes(e));
  if (propiasHall.length) { p += 28; razones.push(`${propiasHall.map(etiqueta).join(', ')}: tu música`); }
  else if (vecinasHall.length) { p += 14; razones.push(`${vecinasHall.map(etiqueta).join(', ')}: cerca de tu estilo`); }
  else if (escenas.length) { p -= 12; razones.push(`pone ${escenas.slice(0, 2).map(etiqueta).join(', ')}`); }

  const canales = new Set(contactos.map(c => c.canal));
  if (canales.has('email')) { p += 18; razones.push(contactos.find(c => c.canal === 'email').fuente === 'sitio' ? 'correo en su web' : 'tiene correo'); }
  else if (canales.has('whatsapp') || canales.has('telefono')) { p += 9; razones.push('tiene WhatsApp o teléfono'); }
  if (canales.has('instagram')) { p += 6; if (!canales.has('email')) razones.push('tiene Instagram'); }

  if (google?.rating && google.resenas) {
    const fama = Math.min(12, Math.log10(google.resenas + 1) * 4) * (google.rating >= 4 ? 1 : google.rating >= 3.5 ? 0.5 : 0);
    p += fama; if (fama >= 6) razones.push(`${google.rating}★ en Google (${google.resenas})`);
  }
  if (google?.negocio === 'CLOSED_PERMANENTLY') { p -= 60; razones.push('cerrado según Google'); }
  if (km != null && rango) p -= Math.min(14, (km / rango) * 14);

  // Lo aprendido: cada rasgo con historial suma o resta según cuánto respondieron lugares parecidos
  let aprendido = 0;
  for (const r of rasgosDe(l, senales, contactos)) {
    const w = pesos[r]; if (!w) continue;
    const n = w.buenos + w.malos;
    aprendido += ((w.buenos + 1) / (n + 2) - 0.5) * Math.min(1, n / 3) * 24;
  }
  aprendido = Math.max(-20, Math.min(20, aprendido));
  if (aprendido > 4) razones.push('parecido a lugares que te respondieron');
  if (aprendido < -4) razones.push('parecido a lugares que no respondieron');
  p += aprendido;

  if (l.estado === 'no') p -= 30;
  if (l.estado === 'respondio' || l.estado === 'fecha') p += 10;
  return { puntaje: Math.round(Math.max(0, Math.min(100, p))), razones: razones.slice(0, 4) };
}
