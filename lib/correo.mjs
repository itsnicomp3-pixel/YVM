// Envío de correos.
// - Cada DJ conecta SU correo (Gmail, Outlook, Yahoo, iCloud, Zoho u otro) con una "contraseña de aplicación".
//   Las propuestas salen desde esa cuenta, así las respuestas de los clubs le llegan directo al DJ.
//   La contraseña se guarda cifrada (AES-256-GCM) con una llave que vive solo en este servidor.
// - El SMTP del .env (SMTP_HOST, SMTP_USER, SMTP_PASS) es el correo de la app: solo para avisos del sistema,
//   como el enlace de "olvidé mi contraseña". Nunca envía propuestas en nombre de un DJ.
import nodemailer from 'nodemailer';
import { randomBytes, createCipheriv, createDecipheriv, createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA = join(dirname(fileURLToPath(import.meta.url)), '..', 'data');

export const PROVEEDORES = {
  gmail: { nombre: 'Gmail', host: 'smtp.gmail.com', port: 465, ayuda: 'https://myaccount.google.com/apppasswords' },
  outlook: { nombre: 'Outlook / Hotmail', host: 'smtp-mail.outlook.com', port: 587, ayuda: 'https://account.live.com/proofs/AppPassword' },
  yahoo: { nombre: 'Yahoo', host: 'smtp.mail.yahoo.com', port: 465, ayuda: 'https://login.yahoo.com/myaccount/security/app-password' },
  icloud: { nombre: 'iCloud', host: 'smtp.mail.me.com', port: 587, ayuda: 'https://account.apple.com/account/manage' },
  zoho: { nombre: 'Zoho', host: 'smtp.zoho.com', port: 465, ayuda: 'https://accounts.zoho.com/home#security/app_password' },
  otro: { nombre: 'Otro (SMTP)', host: '', port: 587, ayuda: '' },
};
export function adivinarProveedor(correo) {
  const d = String(correo || '').split('@')[1]?.toLowerCase() || '';
  if (/^(gmail|googlemail)\./.test(d)) return 'gmail';
  if (/^(outlook|hotmail|live|msn)\./.test(d)) return 'outlook';
  if (/^(yahoo|ymail)\./.test(d)) return 'yahoo';
  if (/^(icloud|me|mac)\./.test(d)) return 'icloud';
  if (/^zoho/.test(d)) return 'zoho';
  return 'otro';
}

// ---------- llave para cifrar las contraseñas de correo (APP_SECRET en .env, o una creada una vez en data/)
let llave = null;
function laLlave() {
  if (llave) return llave;
  if (process.env.APP_SECRET) return (llave = createHash('sha256').update(process.env.APP_SECRET).digest());
  const f = join(DATA, '.llave');
  if (!existsSync(f)) { mkdirSync(DATA, { recursive: true }); writeFileSync(f, randomBytes(32).toString('hex'), { mode: 0o600 }); }
  return (llave = Buffer.from(readFileSync(f, 'utf8').trim(), 'hex'));
}
export function cifrar(texto) {
  const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', laLlave(), iv);
  const datos = Buffer.concat([c.update(String(texto), 'utf8'), c.final()]);
  return [iv, c.getAuthTag(), datos].map(b => b.toString('base64')).join('.');
}
export function descifrar(guardado) {
  const [iv, tag, datos] = String(guardado || '').split('.').map(x => Buffer.from(x, 'base64'));
  const d = createDecipheriv('aes-256-gcm', laLlave(), iv); d.setAuthTag(tag);
  return Buffer.concat([d.update(datos), d.final()]).toString('utf8');
}

// ---------- transporte de un DJ
const transportes = new Map(); // uid -> { firma, t }
function transporteDe(uid, cfg) {
  const firma = `${cfg.host}|${cfg.port}|${cfg.usuario}|${cfg.clave}`;
  const hay = transportes.get(uid);
  if (hay?.firma === firma) return hay.t;
  hay?.t.close();
  const t = nodemailer.createTransport({
    host: cfg.host, port: Number(cfg.port), secure: Number(cfg.port) === 465,
    auth: { user: cfg.usuario, pass: descifrar(cfg.clave) },
    pool: true, maxConnections: 1, connectionTimeout: 20_000, greetingTimeout: 15_000, socketTimeout: 30_000,
  });
  transportes.set(uid, { firma, t });
  return t;
}
export const olvidarTransporte = (uid) => { transportes.get(uid)?.t.close(); transportes.delete(uid); };

// Traduce los errores típicos de SMTP a algo que el DJ entienda
export function explicar(e) {
  const m = String(e?.response || e?.message || e);
  const code = String(e?.code || '');
  if (code === 'EAUTH' || /535|534|auth|credentials|Username and Password/i.test(m))
    return 'Tu proveedor rechazó el usuario o la contraseña. Usa una contraseña de aplicación, no la normal de tu correo.';
  if (/ENOTFOUND|EAI_AGAIN/.test(code + m)) return 'No encuentro el servidor de correo. Revisa el servidor SMTP o tu conexión a internet.';
  if (/ETIMEDOUT|ECONNREFUSED|ESOCKET|ECONNECTION/.test(code + m)) return 'El servidor de correo no respondió. Revisa el servidor y el puerto, o prueba otra vez en un momento.';
  if (/\b(550|553|554)\b|5\.7\./.test(m)) return 'Tu proveedor no dejó salir el correo (límite diario o filtro de spam). Espera un rato antes de seguir.';
  if (/\b(421|450|451|452)\b/.test(m)) return 'Tu proveedor pidió esperar (demasiados envíos seguidos). Prueba otra vez en unos minutos.';
  return 'No se pudo enviar: ' + m.slice(0, 160);
}

// Comprueba que el correo conecta y entra (sin enviar nada)
export async function probarConexion(uid, cfg) {
  olvidarTransporte(uid);
  const t = transporteDe(uid, cfg);
  try { await t.verify(); } catch (e) { olvidarTransporte(uid); throw new Error(explicar(e)); }
}

// Envía un correo desde la cuenta del DJ. Un destinatario por correo: nunca en copia con otros clubs.
export async function enviarComoDj(uid, cfg, { para, asunto, cuerpo, nombre, responderA }) {
  const t = transporteDe(uid, cfg);
  try {
    const info = await t.sendMail({
      from: { name: nombre || cfg.usuario, address: cfg.usuario },
      to: para, subject: asunto, text: cuerpo,
      ...(responderA && responderA.toLowerCase() !== cfg.usuario.toLowerCase() ? { replyTo: responderA } : {}),
    });
    return { id: info.messageId };
  } catch (e) { throw new Error(explicar(e)); }
}

// ---------- correo de la app (.env): solo avisos del sistema
let sistema = null;
export const correoActivo = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
export async function enviarCorreo({ para, asunto, cuerpo }) {
  if (!correoActivo()) throw new Error('El correo de la app no está configurado (SMTP en .env).');
  sistema ||= nodemailer.createTransport({
    host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT || 587), secure: Number(process.env.SMTP_PORT) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  const info = await sistema.sendMail({ from: process.env.SMTP_FROM || process.env.SMTP_USER, to: para, subject: asunto, text: cuerpo });
  return { id: info.messageId };
}
