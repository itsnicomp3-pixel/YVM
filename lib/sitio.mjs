// Lee la web pública de cada lugar (y su Linktree si lo tiene) para sacar correos de booking, WhatsApp,
// redes sociales y la música que programa. Respeta robots.txt, va una página a la vez, con pausa entre
// páginas y un límite de tamaño. No inicia sesión en nada ni entra a Instagram/Facebook (solo guarda el enlace).
import { escenasEnTexto } from './nichos.mjs';

const UA = 'YourVirtualManager/0.1 (app local de booking para DJs)';
const robotsCache = new Map();
const espera = (ms) => new Promise(r => setTimeout(r, ms));

async function descargar(u, max = 700_000) {
  const r = await fetch(u, { headers: { 'User-Agent': UA, Accept: 'text/html,application/xhtml+xml,text/plain' }, redirect: 'follow', signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const ct = r.headers.get('content-type') || '';
  if (!/html|text\/plain/.test(ct)) throw new Error('no es una página');
  const reader = r.body.getReader(); const partes = []; let n = 0;
  while (n < max) { const { done, value } = await reader.read(); if (done) break; partes.push(value); n += value.length; }
  reader.cancel().catch(() => {});
  return { html: Buffer.concat(partes).toString('utf8'), final: r.url };
}

async function permitido(u) {
  const { origin, pathname } = new URL(u);
  if (!robotsCache.has(origin)) {
    let reglas = [];
    try {
      const r = await fetch(origin + '/robots.txt', { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(6000) });
      if (r.ok) {
        let aplica = false;
        for (const linea of (await r.text()).split(/\r?\n/)) {
          const [k, ...v] = linea.split(':'); const val = v.join(':').trim(); const key = k.trim().toLowerCase();
          if (key === 'user-agent') aplica = val === '*' || /yourvirtualmanager/i.test(val);
          else if (aplica && key === 'disallow' && val) reglas.push(val);
        }
      }
    } catch {}
    robotsCache.set(origin, reglas);
  }
  return !robotsCache.get(origin).some(d => pathname.startsWith(d.replace(/\*.*$/, '')));
}

const BASURA_CORREO = /\.(png|jpe?g|gif|webp|svg|css|js)$|sentry|wixpress|example\.|ejemplo\.|domain\.com|email\.com|tucorreo|yourmail|correo@|@sentry|godaddy|wordpress|\bu00/i;
function decodificarCf(hex) { // correos protegidos por Cloudflare (data-cfemail)
  const k = parseInt(hex.slice(0, 2), 16); let s = '';
  for (let i = 2; i < hex.length; i += 2) s += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16) ^ k);
  return s;
}
const texto = (html) => html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#64;|&commat;/g, '@').replace(/\s+/g, ' ');

function extraer(html, base) {
  const out = { emails: new Set(), telefonos: new Set(), whatsapp: new Set(), redes: {}, enlaces: [] };
  const plano = texto(html);
  for (const m of html.matchAll(/mailto:([^"'?>\s]+)/gi)) out.emails.add(decodeURIComponent(m[1]));
  for (const m of html.matchAll(/data-cfemail="([0-9a-f]+)"/gi)) out.emails.add(decodificarCf(m[1]));
  for (const m of (plano + ' ' + html.replace(/\s*\[(at|arroba)\]\s*/gi, '@')).matchAll(/[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}/gi)) out.emails.add(m[0]);
  for (const m of html.matchAll(/href=["']tel:([^"']+)/gi)) out.telefonos.add(decodeURIComponent(m[1]).replace(/[^\d+]/g, ''));
  for (const m of html.matchAll(/(?:wa\.me\/|api\.whatsapp\.com\/send\?phone=|whatsapp:\/\/send\?phone=)(\+?\d{8,15})/gi)) out.whatsapp.add(m[1]);
  const red = (k, re) => { const m = html.match(re); if (m && !out.redes[k]) out.redes[k] = m[0].replace(/["'<>].*$/, '').replace(/\/$/, ''); };
  red('instagram', /https?:\/\/(?:www\.)?instagram\.com\/(?!p\/|reel|explore|accounts|share)[\w.]{2,30}/i);
  red('facebook', /https?:\/\/(?:www\.|m\.)?facebook\.com\/(?!sharer|share|tr\?|plugins|dialog)[\w.-]{2,60}/i);
  red('tiktok', /https?:\/\/(?:www\.)?tiktok\.com\/@[\w.]{2,30}/i);
  red('soundcloud', /https?:\/\/(?:www\.)?soundcloud\.com\/[\w-]{2,40}/i);
  red('ra', /https?:\/\/(?:www\.)?ra\.co\/(?:clubs|promoters)\/\d+/i);
  red('linktree', /https?:\/\/(?:www\.)?linktr\.ee\/[\w.]{2,40}/i);
  for (const m of html.matchAll(/<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]{0,80}?)<\/a>/gi)) {
    if (/contact|contacto|booking|reserv|evento|event|nosotros|about|agenda|artist/i.test(m[1] + ' ' + m[2])) {
      try { const u = new URL(m[1], base); if (u.origin === new URL(base).origin) out.enlaces.push(u.href); } catch {}
    }
  }
  const titulo = (html.match(/<title[^>]*>([^<]{0,200})/i) || [])[1] || '';
  const desc = (html.match(/<meta[^>]+(?:name|property)=["'](?:og:)?description["'][^>]+content=["']([^"']{0,400})/i) || [])[1] || '';
  return { ...out, titulo, desc, plano };
}

// Prioriza correos de booking/eventos y del mismo dominio
function ordenarCorreos(emails, dominio) {
  const nota = (e) => (/booking|artist|evento|event|program|music|musica/.test(e) ? 3 : 0) + (/info|contact|hola|hello|reserv/.test(e) ? 1 : 0) + (dominio && e.endsWith('@' + dominio) ? 2 : 0);
  return [...emails].map(e => e.trim().replace(/^[.\-]+|[.\-]+$/g, '').toLowerCase())
    .filter(e => /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(e) && !BASURA_CORREO.test(e)).sort((a, b) => nota(b) - nota(a));
}

// Recorre la web de un lugar: portada + hasta 2 páginas de contacto/booking + Linktree
export async function leerSitio(web) {
  let u;
  try { u = new URL(/^https?:/i.test(web) ? web : 'https://' + web); } catch { return { error: 'dirección inválida' }; }
  // Si la "web" es una red social, no se entra: se guarda como contacto
  if (/instagram\.com|facebook\.com|tiktok\.com|linktr\.ee|wa\.me/i.test(u.hostname)) {
    const redes = {};
    if (/instagram/.test(u.hostname)) redes.instagram = u.href; else if (/facebook/.test(u.hostname)) redes.facebook = u.href;
    else if (/tiktok/.test(u.hostname)) redes.tiktok = u.href; else if (/linktr/.test(u.hostname)) redes.linktree = u.href;
    if (!redes.linktree) return { emails: [], telefonos: [], whatsapp: [], redes, escenas: [], paginas: 0 };
  }
  const dominio = u.hostname.replace(/^www\./, '');
  const vistos = new Set(); const cola = [u.href];
  const total = { emails: new Set(), telefonos: new Set(), whatsapp: new Set(), redes: {}, textos: [] };
  let paginas = 0, linktree = null;
  while (cola.length && paginas < 4) {
    const pag = cola.shift(); if (vistos.has(pag)) continue; vistos.add(pag);
    try {
      if (!(await permitido(pag))) continue;
      const { html, final } = await descargar(pag);
      const e = extraer(html, final);
      paginas++;
      e.emails.forEach(x => total.emails.add(x)); e.telefonos.forEach(x => total.telefonos.add(x)); e.whatsapp.forEach(x => total.whatsapp.add(x));
      for (const [k, v] of Object.entries(e.redes)) total.redes[k] ||= v;
      total.textos.push(e.titulo, e.desc, e.plano.slice(0, 20000));
      if (paginas === 1) for (const l of [...new Set(e.enlaces)].slice(0, 2)) cola.push(l);
      if (e.redes.linktree && !linktree) { linktree = e.redes.linktree; cola.push(linktree); }
      await espera(800);
    } catch (err) { if (paginas === 0 && pag === u.href) return { error: err.name === 'TimeoutError' ? 'la web tardó demasiado' : err.message }; }
  }
  const unido = total.textos.join(' ');
  return {
    emails: ordenarCorreos(total.emails, dominio).slice(0, 4),
    telefonos: [...total.telefonos].filter(t => t.replace(/\D/g, '').length >= 7).slice(0, 2),
    whatsapp: [...total.whatsapp].slice(0, 2),
    redes: total.redes,
    escenas: escenasEnTexto(unido),
    descripcion: (total.textos[1] || total.textos[0] || '').trim().slice(0, 280),
    paginas,
  };
}
