// La parte de IA: escribe cada propuesta con el perfil del DJ y busca en la web eventos, agencias
// y contactos de booking. Usa Claude a través del SDK oficial de Anthropic.
// Sin credenciales (ANTHROPIC_API_KEY en .env) todo sigue funcionando: los borradores salen de una plantilla
// y la búsqueda web queda apagada.
import { plantillaEn, IDIOMAS_MSG } from './idiomas.mjs';
import Anthropic from '@anthropic-ai/sdk';

const MODELO = process.env.YVM_MODELO || 'claude-opus-5-5';
let cliente = null;

export const iaActiva = () => Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
const claude = () => (cliente ||= new Anthropic());

// Pide a Claude con fallbacks del servidor activados: si un filtro de seguridad rechaza la petición,
// la API la repite en otro modelo dentro de la misma llamada.
async function pedir(params) {
  let mensajes = params.messages;
  for (let vuelta = 0; vuelta < 4; vuelta++) {
    let r;
    try {
      r = await claude().beta.messages.create({
        model: MODELO,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        ...params,
        messages: mensajes,
      });
    } catch (e) {
      if (e instanceof Anthropic.AuthenticationError) throw new Error('La clave de Anthropic no es válida. Revísala en el archivo .env.');
      if (e instanceof Anthropic.RateLimitError) throw new Error('Claude está recibiendo demasiadas peticiones. Prueba en un minuto.');
      if (e instanceof Anthropic.BadRequestError) throw new Error('Claude rechazó la petición: ' + e.message);
      if (e instanceof Anthropic.APIError) throw new Error(`Error de Claude (${e.status}): ${e.message}`);
      throw e;
    }
    if (r.stop_reason === 'refusal') throw new Error('Claude no quiso escribir este mensaje. Escríbelo a mano o cambia el perfil.');
    // La búsqueda web larga puede pausar el turno: se reenvía tal cual para que siga
    if (r.stop_reason === 'pause_turn') { mensajes = [...mensajes, { role: 'assistant', content: r.content }]; continue; }
    return r.content.filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
  }
  throw new Error('La búsqueda tardó demasiado. Prueba con menos rango.');
}

const SISTEMA_BORRADOR = `Escribes propuestas de booking en nombre de un DJ, para clubes, bares, festivales, organizadores de eventos y mánagers.
Reglas:
- Escribe en el idioma del lugar (español si no se sabe), en primera persona del DJ, tono profesional y cercano, sin exagerar.
- Corto: asunto de máximo 70 caracteres y cuerpo de 90 a 160 palabras. Para WhatsApp o Instagram, 50 a 90 palabras y sin asunto formal.
- Usa solo datos del perfil y del lugar que te dan. No inventes fechas, cifras, públicos, logros, nombres ni enlaces.
- Conecta el estilo del DJ con lo que se sabe del lugar; si no se sabe nada del lugar, no lo finjas.
- Propón las fechas libres del perfil si las hay, incluye el enlace del mix y del press kit si existen, y termina con una pregunta concreta.
- Si hay ejemplos de mensajes que el DJ aprobó, imita su forma de escribir.
Responde exactamente con este formato y nada más:
ASUNTO: <asunto>
<línea en blanco>
<cuerpo del mensaje>`;

const REDES_NOMBRE = { instagram: 'Instagram', tiktok: 'TikTok', soundcloud: 'SoundCloud', mixcloud: 'Mixcloud', spotify: 'Spotify', youtube: 'YouTube', beatport: 'Beatport', ra: 'Resident Advisor', facebook: 'Facebook', web: 'Web' };

function datosPerfil(p) {
  return [
    `Nombre artístico: ${p.nombre}`,
    `Ciudad: ${p.ciudad}`,
    p.generos && `Géneros: ${p.generos}`,
    p.bpm && `BPM: ${p.bpm}`,
    p.bio && `Bio: ${p.bio}`,
    p.mix && `Mix: ${p.mix}`,
    p.presskit && `Press kit: ${p.presskit}`,
    ...Object.entries(p.redes || {}).filter(([, v]) => v).map(([k, v]) => `${REDES_NOMBRE[k] || k}: ${v}`),
    p.perfilPublico && `Perfil público de booking (enlázalo): ${p.perfilPublico}`,
    p.fechas && `Fechas libres: ${p.fechas}`,
    p.cache && `Caché: ${p.cache}`,
    p.notas && `Notas del DJ: ${p.notas}`,
  ].filter(Boolean).join('\n');
}

function datosLugar(l) {
  return [
    `Nombre: ${l.nombre}`,
    `Tipo: ${l.tipo}`,
    l.zona && `Zona: ${l.zona}`,
    `Distancia desde la ciudad del DJ: ${l.km} km`,
    l.generos && `Música que pone: ${l.generos}`,
    l.descripcion && `Lo que se sabe: ${l.descripcion}`,
    l.fecha && `Evento: ${l.fecha}`,
  ].filter(Boolean).join('\n');
}

export async function escribirBorrador({ perfil, lugar, canal, aprobados = [], idioma = 'es' }) {
  if (!iaActiva()) return plantilla({ perfil, lugar, canal, idioma });
  const ejemplos = aprobados.slice(-3).map((m, i) => `Ejemplo ${i + 1} (aprobado por el DJ):\nASUNTO: ${m.asunto}\n\n${m.cuerpo}`).join('\n\n');
  const texto = await pedir({
    max_tokens: 4000,
    output_config: { effort: 'low' },
    system: SISTEMA_BORRADOR,
    messages: [{ role: 'user', content: `Canal: ${canal}\nIdioma: escribe el asunto y el mensaje completos en ${IDIOMAS_MSG[idioma] || 'Español'} (deja ASUNTO: tal cual como etiqueta).\n\nPERFIL DEL DJ\n${datosPerfil(perfil)}\n\nLUGAR\n${datosLugar(lugar)}${ejemplos ? `\n\nMENSAJES QUE EL DJ YA APROBÓ\n${ejemplos}` : ''}` }],
  });
  const m = texto.match(/^ASUNTO:\s*(.+)\n+([\s\S]+)$/i);
  return m ? { asunto: m[1].trim(), cuerpo: m[2].trim(), autor: 'ia' } : { asunto: `${perfil.nombre} · propuesta de fecha`, cuerpo: texto, autor: 'ia' };
}

export function plantilla({ perfil, lugar, canal, idioma = 'es' }) { return plantillaEn(idioma, { perfil, lugar, canal }); }
const SISTEMA_WEB = `Buscas en la web oportunidades de booking para un DJ: eventos y festivales próximos, organizadores, agencias de booking y mánagers de artistas, y sus contactos públicos de booking.
Solo devuelves lo que encontraste en fuentes web reales; nada inventado. Si no hay correo público, deja el campo vacío.
Al terminar, responde solo con un bloque JSON válido, sin texto antes ni después, con esta forma:
{"resultados":[{"nombre":"","tipo":"club|bar|evento|colectivo|agencia|manager","ciudad":"","fecha":"","generos":"","descripcion":"","email":"","telefono":"","web":"","instagram":"","fuente":""}]}
En "fuente" pon la URL donde viste el dato. En "generos" la música que programa o representa, si se sabe.`;

function sacarJson(texto) {
  const bloque = texto.match(/```(?:json)?\s*([\s\S]*?)```/);
  const crudo = bloque ? bloque[1] : texto.slice(texto.indexOf('{'), texto.lastIndexOf('}') + 1);
  try { return JSON.parse(crudo); } catch { return null; }
}

export async function buscarEnWeb({ perfil, centro, km, que, texto: libre }) {
  if (!iaActiva()) throw new Error('La búsqueda web necesita la clave de Anthropic en el archivo .env.');
  const pedido = que === 'contacto'
    ? `Busca el correo de booking, WhatsApp e Instagram públicos de este lugar: ${perfil.lugarNombre} (${perfil.lugarZona || centro.nombre}). Revisa su web, Google Maps, Instagram y directorios. Devuelve un solo resultado.`
    : libre
    ? `DJ: ${perfil.nombre}, géneros: ${perfil.generos || 'sin especificar'}.
Busca ${libre}. Radio: ${km} km o menos de ${centro.nombre}. Solo lugares, eventos o personas que de verdad contraten o programen DJs. Máximo 12 resultados.`
    : `DJ: ${perfil.nombre}, géneros: ${perfil.generos || 'sin especificar'}.
Busca ${que === 'agencias' ? 'agencias de booking, mánagers de DJs y productoras de eventos electrónicos' : 'eventos, fiestas y festivales de música electrónica o con DJ de los próximos 3 meses'} a ${km} km o menos de ${centro.nombre}.
Prioriza lo que encaje con sus géneros. Máximo 12 resultados.`;
  const texto = await pedir({
    max_tokens: 16000,
    output_config: { effort: 'medium' },
    system: SISTEMA_WEB,
    tools: [{ type: 'web_search_20260209', name: 'web_search', max_uses: 6 }],
    messages: [{ role: 'user', content: pedido }],
  });
  const json = sacarJson(texto);
  if (!json || !Array.isArray(json.resultados)) throw new Error('La búsqueda web no devolvió resultados legibles. Prueba otra vez.');
  return json.resultados;
}
