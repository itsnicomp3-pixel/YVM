// Cola de envío de cada DJ. Cuando el DJ aprueba varios correos a la vez, salen de a uno, desde su propio
// correo, con una pausa entre cada uno (como si los mandara a mano) y con un tope diario. Así su cuenta
// no queda marcada como spam y cada club recibe un correo solo para él (nunca en copia con otros).
import * as C from './cuentas.mjs';
import * as B from './base.mjs';
import { enviarComoDj } from './correo.mjs';

export const MAX_DIA = Math.max(1, parseInt(process.env.MAX_ENVIOS_DIA, 10) || 40);
const PAUSA = [Math.max(2, parseInt(process.env.PAUSA_ENVIO_MIN, 10) || 12), Math.max(3, parseInt(process.env.PAUSA_ENVIO_MAX, 10) || 25)];
const colas = new Map(); // uid -> { ids, total, enviados, fallidos, actual, parar, siguiente, fin }
const hoy = () => new Date().toISOString().slice(0, 10);

export const enviadosHoy = (uid) => C.mensajes(uid).filter(m => m.via === 'smtp' && String(m.enviado || '').startsWith(hoy())).length;
export const quedanHoy = (uid) => Math.max(0, MAX_DIA - enviadosHoy(uid) - (colas.get(uid)?.ids.length || 0));

// Al arrancar: lo que quedó "en cola" vuelve a borrador para que el DJ decida otra vez
export function recuperar() {
  for (const { uid, m } of C.mensajesEnCola()) C.guardarMensaje(uid, { ...m, estado: 'borrador', error: 'El envío se interrumpió. Revísalo y envíalo otra vez.' });
}

export function estado(uid) {
  const c = colas.get(uid);
  return {
    activo: !!c && !c.fin, total: c?.total || 0, enviados: c?.enviados || 0, fallidos: c?.fallidos || 0,
    pendientes: c?.ids.length || 0, actual: c?.actual || '', siguiente: c?.siguiente || 0, error: c?.error || '',
    enviadosHoy: enviadosHoy(uid), limite: MAX_DIA,
  };
}

// Envía uno ya aprobado (usado por "Aprobar y enviar" y por la cola)
export async function enviarUno(uid, msg) {
  const cfg = C.correoDe(uid);
  if (!cfg) throw new Error('Conecta tu correo en Perfil para enviar desde tu cuenta.');
  const c = C.cuenta(uid);
  await enviarComoDj(uid, cfg, { para: msg.para, asunto: msg.asunto, cuerpo: msg.cuerpo, nombre: c.perfil.nombre, responderA: c.perfil.correo });
  Object.assign(msg, { estado: 'enviado', enviado: new Date().toISOString(), via: 'smtp', de: cfg.usuario });
  delete msg.error;
  C.guardarMensaje(uid, msg);
  if (B.lugar(msg.lugarId)) C.ponerEstado(uid, msg.lugarId, 'enviado');
  return msg;
}

export function encolar(uid, ids) {
  if (!C.correoDe(uid)) throw new Error('Conecta tu correo en Perfil para enviar desde tu cuenta.');
  const libres = quedanHoy(uid);
  if (!libres) throw new Error(`Ya enviaste ${MAX_DIA} correos hoy, el tope diario para cuidar tu cuenta. Sigue mañana.`);
  const usar = ids.slice(0, libres);
  for (const id of usar) { const m = C.mensaje(uid, id); if (m) C.guardarMensaje(uid, { ...m, estado: 'en_cola', error: undefined }); }
  let c = colas.get(uid);
  if (!c || c.fin) { c = { ids: [], total: 0, enviados: 0, fallidos: 0, actual: '', fin: false }; colas.set(uid, c); trabajar(uid, c); }
  c.ids.push(...usar); c.total += usar.length;
  return { encolados: usar.length, fuera: ids.length - usar.length };
}

export function parar(uid) {
  const c = colas.get(uid); if (!c) return;
  for (const id of c.ids.splice(0)) { const m = C.mensaje(uid, id); if (m?.estado === 'en_cola') C.guardarMensaje(uid, { ...m, estado: 'borrador' }); }
  c.parar = true;
}

const dormir = (ms, c) => new Promise(r => { const t = setTimeout(r, ms); c.despertar = () => { clearTimeout(t); r(); }; });

async function trabajar(uid, c) {
  await new Promise(r => setTimeout(r, 50)); // deja que entren los primeros ids
  while (c.ids.length && !c.parar) {
    const id = c.ids.shift();
    const msg = C.mensaje(uid, id);
    if (!msg || msg.estado !== 'en_cola') continue;
    c.actual = msg.lugarNombre;
    try {
      await enviarUno(uid, msg);
      c.enviados++;
    } catch (e) {
      c.fallidos++;
      C.guardarMensaje(uid, { ...msg, estado: 'borrador', error: e.message });
      // Si el proveedor rechaza la cuenta o pide frenar, no tiene sentido seguir: el resto vuelve a borrador
      if (/rechazó el usuario|no dejó salir|pidió esperar|no respondió|No encuentro/.test(e.message)) { c.error = e.message; parar(uid); break; }
    }
    c.actual = '';
    if (c.ids.length && !c.parar) {
      const ms = (PAUSA[0] + Math.random() * (PAUSA[1] - PAUSA[0])) * 1000;
      c.siguiente = Date.now() + ms;
      await dormir(ms, c);
      c.siguiente = 0;
    }
  }
  c.fin = true;
  B.anotar('envio', `Envío en lote: ${c.enviados} correos enviados, ${c.fallidos} con error`);
}
