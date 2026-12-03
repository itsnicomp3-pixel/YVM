// Google Maps (Places API New, Text Search). Necesita GOOGLE_MAPS_API_KEY en .env y es de pago por consulta:
// el motor respeta GOOGLE_MAX_DIARIO (consultas por día). Solo se pide lo que la app usa (field mask).
// Por las condiciones de Google, el place ID se guarda siempre y el resto se guarda como caché de 30 días.

export const googleActivo = () => Boolean(process.env.GOOGLE_MAPS_API_KEY);

const CAMPOS = ['places.id', 'places.displayName', 'places.formattedAddress', 'places.shortFormattedAddress', 'places.location',
  'places.types', 'places.primaryType', 'places.businessStatus', 'places.googleMapsUri', 'places.websiteUri',
  'places.nationalPhoneNumber', 'places.internationalPhoneNumber', 'places.rating', 'places.userRatingCount', 'nextPageToken'].join(',');

function rectangulo(c, km) {
  const dLat = km / 111.32, dLon = Math.min(89, km / (111.32 * Math.max(0.2, Math.cos(c.lat * Math.PI / 180))));
  return { low: { latitude: c.lat - dLat, longitude: c.lon - dLon }, high: { latitude: c.lat + dLat, longitude: c.lon + dLon } };
}

// Una consulta de texto ("club de techno Medellín") restringida al rango. Hasta `paginas` páginas de 20.
export async function buscarGoogle({ texto, tipo, centro, km, paginas = 1 }) {
  if (!googleActivo()) throw new Error('Falta GOOGLE_MAPS_API_KEY en .env');
  const salida = [];
  let pageToken;
  for (let i = 0; i < paginas; i++) {
    const body = { textQuery: texto, languageCode: 'es', pageSize: 20, locationRestriction: { rectangle: rectangulo(centro, km) } };
    if (tipo) body.includedType = tipo;
    if (pageToken) body.pageToken = pageToken;
    const r = await fetch('https://places.googleapis.com/v1/places:searchText', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': process.env.GOOGLE_MAPS_API_KEY, 'X-Goog-FieldMask': CAMPOS },
      body: JSON.stringify(body), signal: AbortSignal.timeout(30000),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      const msg = j.error?.message || `HTTP ${r.status}`;
      if (r.status === 403 || r.status === 401) throw new Error(`Google rechazó la clave (${msg}). Revisa que Places API (New) esté activada.`);
      throw new Error(`Google Maps: ${msg}`);
    }
    for (const p of j.places || []) {
      salida.push({
        google_id: p.id,
        nombre: p.displayName?.text || '',
        direccion: p.shortFormattedAddress || p.formattedAddress || '',
        lat: p.location?.latitude, lon: p.location?.longitude,
        web: p.websiteUri || '',
        telefono: p.internationalPhoneNumber || p.nationalPhoneNumber || '',
        rating: p.rating ?? null, resenas: p.userRatingCount ?? null,
        mapa: p.googleMapsUri || '', negocio: p.businessStatus || '',
        tipos: [p.primaryType, ...(p.types || [])].filter(Boolean).join(','),
      });
    }
    pageToken = j.nextPageToken;
    if (!pageToken) break;
  }
  return salida;
}

// Tipo de la app a partir de los tipos de Google
export function tipoGoogle(tipos) {
  const t = String(tipos || '');
  if (/night_club/.test(t)) return 'club';
  if (/event_venue|banquet_hall|concert_hall|performing_arts/.test(t)) return 'sala';
  if (/bar|pub|wine_bar|cocktail/.test(t)) return 'bar';
  return 'bar';
}
