// Idiomas según el país.
// - La app (panel y perfil público) se ve en español, inglés o portugués según el país de la ciudad del DJ.
//   El DJ puede elegir otro idioma en su perfil.
// - Las propuestas a los clubs salen en el idioma del país (7 idiomas). El DJ puede cambiarlo en cada mensaje.

const ES = 'ar bo cl co cr cu do ec es gq gt hn mx ni pa pe pr py sv uy ve';
const PT = 'br pt ao mz cv gw st tl';
const FR = 'fr mc lu sn ci cm ml bf ne tg bj ga cg cd mg ht';
const DE = 'de at li';
const IT = 'it sm va';
const NL = 'nl sr';
const en = (lista) => new Set(lista.split(' '));
const PAISES = { es: en(ES), pt: en(PT), fr: en(FR), de: en(DE), it: en(IT), nl: en(NL) };

export const IDIOMAS_APP = { es: 'Español', en: 'English', pt: 'Português' };
export const IDIOMAS_MSG = { es: 'Español', en: 'English', pt: 'Português', fr: 'Français', de: 'Deutsch', it: 'Italiano', nl: 'Nederlands' };

// Idioma de la app para un país (código ISO de 2 letras)
export function idiomaApp(pais) {
  const p = String(pais || '').toLowerCase();
  if (PAISES.es.has(p)) return 'es';
  if (PAISES.pt.has(p)) return 'pt';
  return p ? 'en' : 'es';
}
// Idioma de las propuestas para un país. Bélgica y Suiza tienen varios idiomas: se usa el más común en la escena.
export function idiomaMensajes(pais) {
  const p = String(pais || '').toLowerCase();
  if (p === 'be') return 'nl';
  if (p === 'ch') return 'de';
  for (const [k, set] of Object.entries(PAISES)) if (set.has(p)) return k;
  return p ? 'en' : 'es';
}

// Plantilla de propuesta por idioma (la IA, si está activa, escribe en el idioma pedido)
const T = {
  es: { hola: (n, c) => c ? `Hola, equipo de ${n}:` : `Hola, ${n}.`, soy: (p, ciudad, estilo, n) => `Soy ${p}, DJ de ${ciudad}. ${estilo}. Me encantaría tocar en ${n}.`,
    toco: (g, bpm) => `Toco ${g}${bpm ? ` (${bpm} BPM)` : ''}`, soyDj: 'Soy DJ', fechas: (f) => `Tengo libres estas fechas: ${f}.`, adapto: 'Me adapto a las fechas que tengan disponibles.',
    perfil: 'Mi perfil', mix: 'Mi último mix', pregunta: '¿Con quién puedo hablar para revisar una fecha?', gracias: 'Gracias', asunto: 'propuesta de fecha' },
  en: { hola: (n, c) => c ? `Hi ${n} team,` : `Hi ${n}!`, soy: (p, ciudad, estilo, n) => `I'm ${p}, a DJ based in ${ciudad}. ${estilo}. I'd love to play at ${n}.`,
    toco: (g, bpm) => `I play ${g}${bpm ? ` (${bpm} BPM)` : ''}`, soyDj: "I'm a DJ", fechas: (f) => `I'm available on these dates: ${f}.`, adapto: "I'm flexible with whatever dates you have open.",
    perfil: 'My profile', mix: 'My latest mix', pregunta: 'Who should I talk to about booking a date?', gracias: 'Thanks', asunto: 'booking inquiry' },
  pt: { hola: (n, c) => c ? `Olá, equipe do ${n}:` : `Olá, ${n}!`, soy: (p, ciudad, estilo, n) => `Sou ${p}, DJ de ${ciudad}. ${estilo}. Adoraria tocar no ${n}.`,
    toco: (g, bpm) => `Toco ${g}${bpm ? ` (${bpm} BPM)` : ''}`, soyDj: 'Sou DJ', fechas: (f) => `Tenho estas datas livres: ${f}.`, adapto: 'Me adapto às datas que vocês tiverem disponíveis.',
    perfil: 'Meu perfil', mix: 'Meu último mix', pregunta: 'Com quem posso falar para ver uma data?', gracias: 'Obrigado', asunto: 'proposta de data' },
  fr: { hola: (n, c) => c ? `Bonjour l'équipe de ${n},` : `Bonjour ${n} !`, soy: (p, ciudad, estilo, n) => `Je suis ${p}, DJ basé à ${ciudad}. ${estilo}. J'adorerais jouer à ${n}.`,
    toco: (g, bpm) => `Je joue ${g}${bpm ? ` (${bpm} BPM)` : ''}`, soyDj: 'Je suis DJ', fechas: (f) => `Je suis disponible à ces dates : ${f}.`, adapto: "Je m'adapte aux dates que vous avez de libre.",
    perfil: 'Mon profil', mix: 'Mon dernier mix', pregunta: 'À qui puis-je parler pour caler une date ?', gracias: 'Merci', asunto: 'proposition de date' },
  de: { hola: (n, c) => c ? `Hallo ${n}-Team,` : `Hallo ${n}!`, soy: (p, ciudad, estilo, n) => `Ich bin ${p}, DJ aus ${ciudad}. ${estilo}. Ich würde sehr gern im ${n} spielen.`,
    toco: (g, bpm) => `Ich spiele ${g}${bpm ? ` (${bpm} BPM)` : ''}`, soyDj: 'Ich bin DJ', fechas: (f) => `An diesen Terminen bin ich frei: ${f}.`, adapto: 'Ich richte mich gern nach euren freien Terminen.',
    perfil: 'Mein Profil', mix: 'Mein neuester Mix', pregunta: 'Mit wem kann ich über einen Termin sprechen?', gracias: 'Danke', asunto: 'Booking-Anfrage' },
  it: { hola: (n, c) => c ? `Ciao team di ${n},` : `Ciao ${n}!`, soy: (p, ciudad, estilo, n) => `Sono ${p}, DJ di ${ciudad}. ${estilo}. Mi piacerebbe molto suonare al ${n}.`,
    toco: (g, bpm) => `Suono ${g}${bpm ? ` (${bpm} BPM)` : ''}`, soyDj: 'Sono un DJ', fechas: (f) => `Sono libero in queste date: ${f}.`, adapto: 'Mi adatto alle date che avete disponibili.',
    perfil: 'Il mio profilo', mix: 'Il mio ultimo mix', pregunta: 'Con chi posso parlare per fissare una data?', gracias: 'Grazie', asunto: 'proposta di data' },
  nl: { hola: (n, c) => c ? `Hoi team van ${n},` : `Hoi ${n}!`, soy: (p, ciudad, estilo, n) => `Ik ben ${p}, DJ uit ${ciudad}. ${estilo}. Ik zou heel graag bij ${n} draaien.`,
    toco: (g, bpm) => `Ik draai ${g}${bpm ? ` (${bpm} BPM)` : ''}`, soyDj: 'Ik ben DJ', fechas: (f) => `Ik ben vrij op deze data: ${f}.`, adapto: 'Ik pas me graag aan jullie beschikbare data aan.',
    perfil: 'Mijn profiel', mix: 'Mijn nieuwste mix', pregunta: 'Met wie kan ik een datum bespreken?', gracias: 'Bedankt', asunto: 'boekingsaanvraag' },
};

export function plantillaEn(idioma, { perfil: p, lugar: l, canal }) {
  const t = T[idioma] || T.es;
  const ciudad = String(p.ciudad || '').split(',')[0];
  const partes = [
    t.hola(l.nombre, canal === 'correo'),
    t.soy(p.nombre, ciudad, p.generos ? t.toco(p.generos, p.bpm) : t.soyDj, l.nombre),
    p.fechas ? t.fechas(p.fechas) : t.adapto,
    [p.perfilPublico && `${t.perfil}: ${p.perfilPublico}`, p.mix && `${t.mix}: ${p.mix}`, p.presskit && `Press kit: ${p.presskit}`,
      p.redes?.instagram && `Instagram: ${p.redes.instagram}`].filter(Boolean).join('\n'),
    t.pregunta,
    `${t.gracias},\n${p.nombre}`,
  ].filter(Boolean);
  return { asunto: `${p.nombre} · ${p.generos ? p.generos.split(',')[0].trim() + ' · ' : ''}${t.asunto}`, cuerpo: partes.join('\n\n'), autor: 'plantilla' };
}
