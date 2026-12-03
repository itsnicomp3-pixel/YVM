// Your Virtual Manager: el panel. Habla con el servidor por /api/* y nunca envía nada sin el clic del DJ.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const url = (u) => /^https?:\/\//i.test(u || '') ? u : '';
  // Algunas webs traen textos con &#8217; o &amp;: se pasan a letras normales antes de mostrarlos (y luego se escapan)
  const sinEntidades = (s) => { const t = document.createElement('textarea'); t.innerHTML = String(s || ''); return t.value; };

  const S = { elegidos: new Set(), perfil: null, ia: false, correo: false, lugares: [], mensajes: [], activo: null, msgActivo: null, centro: null };
  const TIPO = { club: 'Discoteca', bar: 'Bar', sala: 'Sala de eventos', evento: 'Evento', agencia: 'Agencia', manager: 'Mánager', colectivo: 'Colectivo / promotora' };
  const ESTADO = { nuevo: 'Nuevo', enviado: 'Enviado', respondio: 'Respondió', fecha: 'Fecha confirmada', no: 'No interesa', descartado: 'Descartado', borrador: 'Borrador', en_cola: 'En cola' };

  async function api(ruta, datos) {
    const r = await fetch(ruta, datos === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) });
    const j = await r.json().catch(() => ({}));
    if (r.status === 401 && !/\/api\/(entrar|clave|restablecer|olvide)/.test(ruta)) mostrarAcceso();
    if (!r.ok) throw new Error(j.error || `Error ${r.status}`);
    return j;
  }

  let tToast;
  function aviso(texto, error = false) {
    const t = $('[data-toast]');
    t.textContent = texto; t.classList.toggle('error', error); t.hidden = false;
    clearTimeout(tToast); tToast = setTimeout(() => { t.hidden = true; }, error ? 7000 : 3500);
  }
  async function conCarga(btn, fn) {
    btn?.classList.add('cargando');
    try { return await fn(); } catch (e) { aviso(e.message, true); } finally { btn?.classList.remove('cargando'); }
  }

  // ---------- pestañas
  function ir(tab) {
    $$('.tab').forEach(b => { if (b.dataset.tab === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    if (!S.cuenta) return mostrarAcceso();
    $$('[data-vista]').forEach(v => { v.hidden = v.dataset.vista !== tab; });
    history.replaceState(null, '', '#' + tab);
    if (tab === 'mensajes') cargarMensajes();
  }
  $$('.tab').forEach(b => b.addEventListener('click', () => ir(b.dataset.tab)));

  // ---------- idiomas (la app según el país del DJ; las propuestas según el país de los clubs)
  const opcionesMsg = (sel) => Object.entries(S.idiomas?.idiomasMensajes || {}).map(([k, n]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${esc(n)}</option>`).join('');
  function pintarIdiomas() {
    const e = S.idiomas; if (!e?.idiomasApp) return;
    $('[data-idioma-app]').innerHTML = `<option value="">${esc(I18N.t(`Automático (según tu país: ${e.idiomasApp[e.idiomaAuto]})`))}</option>`
      + Object.entries(e.idiomasApp).map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join('');
    $('[data-idioma-app]').value = e.perfil?.idioma || '';
    $('[data-lote-idioma]').innerHTML = opcionesMsg(e.idiomaMensajes);
  }

  // ---------- acceso: entrar o crear cuenta
  function mostrarAcceso() {
    $$('[data-solo-sesion]').forEach(x => { x.hidden = true; });
    $$('[data-vista]').forEach(v => { v.hidden = v.dataset.vista !== 'acceso'; });
    document.title = 'Entrar · Your Virtual Manager';
  }
  function modoAcceso(modo) {
    $('.segmento').hidden = modo === 'olvide' || modo === 'restablecer';
    $$('.segmento [data-modo]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.modo === modo)));
    for (const m of ['entrar', 'registro', 'olvide', 'restablecer']) $(`[data-form-${m}]`).hidden = modo !== m;
    $(`[data-form-${modo}] input`)?.focus();
  }
  $('[data-ir-olvide]').addEventListener('click', () => {
    $('[data-form-olvide]').elements.correo.value = $('[data-form-entrar]').elements.correo.value;
    modoAcceso('olvide');
  });
  $$('[data-volver-entrar]').forEach(b => b.addEventListener('click', () => {
    if (location.hash.startsWith('#restablecer')) history.replaceState(null, '', 'app.html');
    modoAcceso(b.closest('[data-form-restablecer]') ? 'olvide' : 'entrar');
  }));
  $('[data-form-olvide]').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const f = ev.currentTarget, correo = f.elements.correo.value.trim();
    $('[data-ok-olvide]').textContent = ''; $('[data-error-olvide]').textContent = '';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo)) { $('[data-error-olvide]').textContent = 'Escribe el correo de tu cuenta.'; return; }
    conCarga(f.querySelector('[type=submit]'), async () => {
      try {
        const r = await api('/api/olvide', { correo });
        $('[data-ok-olvide]').textContent = r.porCorreo
          ? `Si hay una cuenta con ${correo}, te llega un correo en unos minutos. Revisa también el spam.`
          : 'El envío de correos no está configurado en esta app: el enlace quedó en la ventana del servidor.';
      } catch (e) { $('[data-error-olvide]').textContent = e.message; }
    });
  });
  // El enlace del correo abre app.html#restablecer=<token>
  async function abrirRestablecer() {
    const token = location.hash.slice('#restablecer='.length);
    mostrarAcceso(); modoAcceso('restablecer');
    const { valido } = await api('/api/restablecer?t=' + encodeURIComponent(token));
    if (!valido) {
      $('[data-error-restablecer]').textContent = 'Este enlace ya se usó o venció. Pide uno nuevo.';
      $('[data-form-restablecer] [type=submit]').disabled = true;
      $('[data-form-restablecer] [data-volver-entrar]').hidden = false;
    }
    $('[data-form-restablecer]').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const nueva = ev.currentTarget.elements.nueva.value, err = $('[data-error-restablecer]');
      err.textContent = '';
      if (nueva.length < 8) { err.textContent = 'La contraseña debe tener al menos 8 caracteres.'; return; }
      conCarga(ev.currentTarget.querySelector('[type=submit]'), async () => {
        try { await api('/api/restablecer', { token, nueva }); } catch (e) { err.textContent = e.message; return; }
        location.replace('app.html#buscar'); location.reload();
      });
    });
  }
  $$('.segmento [data-modo]').forEach(b => b.addEventListener('click', () => modoAcceso(b.dataset.modo)));
  $$('[data-ver-clave]').forEach(b => b.addEventListener('click', () => {
    const i = b.previousElementSibling; const ver = i.type === 'password';
    i.type = ver ? 'text' : 'password'; b.textContent = ver ? 'Ocultar' : 'Ver';
  }));
  function enviarAcceso(form, ruta, error) {
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const datos = Object.fromEntries(new FormData(form).entries());
      const err = $(error); err.textContent = '';
      const falta = [...form.elements].find(el => el.required && !el.value.trim());
      if (falta) { err.textContent = 'Completa todos los campos.'; falta.focus(); return; }
      if (ruta === '/api/registro' && datos.clave.length < 8) { err.textContent = 'La contraseña debe tener al menos 8 caracteres.'; return; }
      conCarga(form.querySelector('[type=submit]'), async () => {
        try { await api(ruta, datos); } catch (e) { err.textContent = e.message; return; }
        location.replace('app.html#buscar'); location.reload();
      });
    });
  }
  enviarAcceso($('[data-form-entrar]'), '/api/entrar', '[data-error-entrar]');
  enviarAcceso($('[data-form-registro]'), '/api/registro', '[data-error-registro]');

  // ---------- la cuenta en la cabecera
  const iniciales = (n) => String(n || 'DJ').replace(/^dj\s+/i, '').split(/\s+/).slice(0, 2).map(x => x[0] || '').join('').toUpperCase() || 'DJ';
  function pintarCuenta() {
    const c = S.cuenta; if (!c) return;
    $('[data-cuenta-nombre]').textContent = c.perfil.nombre || c.correo;
    $('[data-cuenta-correo]').textContent = c.correo;
    $('[data-av]').innerHTML = c.foto ? `<img src="${esc(c.foto)}" alt="">` : esc(iniciales(c.perfil.nombre));
    $$('[data-publico]').forEach(a => { a.href = '/dj/' + encodeURIComponent(c.slug); });
  }
  const menu = $('[data-cuenta-menu]'), btnCuenta = $('[data-cuenta-btn]');
  const abrirMenu = (si) => { menu.hidden = !si; btnCuenta.setAttribute('aria-expanded', String(si)); };
  btnCuenta.addEventListener('click', (ev) => { ev.stopPropagation(); abrirMenu(menu.hidden); });
  document.addEventListener('click', (ev) => { if (!ev.target.closest('.cuenta')) abrirMenu(false); });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && !menu.hidden) { abrirMenu(false); btnCuenta.focus(); } });
  menu.addEventListener('click', (ev) => {
    const b = ev.target.closest('button, a'); if (!b) return;
    abrirMenu(false);
    if (b.dataset.ir) ir(b.dataset.ir);
    if ('salir' in b.dataset) api('/api/salir', {}).finally(() => { location.replace('app.html'); });
  });

  // ---------- estado inicial
  async function iniciar() {
    const e = await api('/api/estado');
    Object.assign(S, { perfil: e.perfil, ia: e.ia, correo: e.correo, google: e.google, cuenta: e.cuenta, idiomas: e });
    I18N.poner(e.sesion ? e.idioma : I18N.inicial());
    pintarIdiomas();
    if (location.hash.startsWith('#restablecer=')) return abrirRestablecer();
    if (!e.sesion) { mostrarAcceso(); modoAcceso(location.hash === '#registro' ? 'registro' : 'entrar'); return; }
    $$('[data-solo-sesion]').forEach(x => { x.hidden = false; });
    document.title = 'Mi panel · Your Virtual Manager';
    pintarCuenta();
    cargarCorreo().catch(() => {});
    $('[data-modos]').innerHTML =
      `<span class="modo ${e.ia ? 'on' : ''}" title="${e.ia ? 'Borradores y búsqueda web con Claude' : 'Pon ANTHROPIC_API_KEY en .env para activar la IA'}">${e.ia ? 'IA activa' : 'Sin IA: plantillas'}</span>` +
      `<span class="modo ${e.correo ? 'on' : ''}" title="${e.correo ? 'Las propuestas salen desde tu propio correo' : 'Conéctalo en Perfil para enviar directo'}">${e.correo ? 'Correo conectado' : 'Correo sin conectar'}</span>`;
    $$('[data-web]').forEach(b => { b.disabled = !e.ia; if (!e.ia) b.title = 'Necesita la clave de Anthropic en .env'; });
    llenarPerfil();
    if (!S.perfil) { ir('perfil'); aviso('Empieza creando tu perfil de DJ.'); return; }
    $('[data-ciudad]').textContent = S.perfil.ciudad.split(',')[0];
    $('#km').value = S.perfil.rango || 80; pintarKm();
    const tab = location.hash.slice(1);
    ir(['buscar', 'mensajes', 'perfil'].includes(tab) ? tab : 'buscar');
    contarBorradores();
    buscar(null, true);
    vigilarMotor();
  }

  // ---------- perfil
  const REDES = ['instagram', 'tiktok', 'soundcloud', 'mixcloud', 'spotify', 'youtube', 'beatport', 'ra', 'facebook', 'web'];
  const NOMBRE_RED = { instagram: 'Instagram', tiktok: 'TikTok', soundcloud: 'SoundCloud', mixcloud: 'Mixcloud', spotify: 'Spotify', youtube: 'YouTube', beatport: 'Beatport', ra: 'Resident Advisor', facebook: 'Facebook', web: 'Web' };
  function llenarPerfil() {
    const f = $('[data-perfil]'), p = S.perfil || {};
    for (const el of f.elements) {
      if (!el.name) continue;
      if (el.name.startsWith('red_')) el.value = p.redes?.[el.name.slice(4)] || '';
      else if (el.type === 'checkbox') el.checked = !!p[el.name];
      else if (el.name === 'idioma') el.value = p.idioma || '';
      else if (p[el.name] != null) el.value = p[el.name];
    }
    pintarTarjeta(p);
  }
  // La tarjeta de la izquierda muestra el perfil tal como queda, mientras se escribe
  function pintarTarjeta(p) {
    const c = S.cuenta || {};
    $('[data-t-nombre]').textContent = p.nombre || 'Tu nombre artístico';
    $('[data-t-meta]').textContent = [String(p.ciudad || '').split(',')[0], p.generos].filter(Boolean).join(' · ');
    $('[data-t-bio]').textContent = p.bio || '';
    $('[data-iniciales]').textContent = iniciales(p.nombre);
    const img = $('[data-foto]');
    if (c.foto) { img.src = c.foto; img.hidden = false; } else img.hidden = true;
    $('[data-foto-txt]').textContent = c.foto ? 'Cambiar foto' : 'Subir foto';
    $('[data-t-redes]').innerHTML = REDES.filter(k => url(p.redes?.[k])).map(k =>
      `<a href="${esc(p.redes[k])}" target="_blank" rel="noopener" aria-label="${NOMBRE_RED[k]}" title="${NOMBRE_RED[k]}"><i class="ico ico-${k}">${k === 'ra' ? 'RA' : ''}</i></a>`).join('');
  }
  function datosFormPerfil() {
    const f = $('[data-perfil]');
    const d = Object.fromEntries(new FormData(f).entries());
    d.mostrarCorreo = f.elements.mostrarCorreo.checked;
    return d;
  }
  $('[data-perfil]').addEventListener('input', () => {
    const d = datosFormPerfil();
    const redes = {};
    for (const k of REDES) { const v = (d['red_' + k] || '').trim(); if (v) redes[k] = /^https?:\/\//.test(v) ? v : 'https://' + v.replace(/^@/, ''); }
    pintarTarjeta({ ...d, redes });
  });
  $('[data-perfil]').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const f = ev.currentTarget;
    const datos = datosFormPerfil();
    if (!datos.nombre.trim() || !datos.ciudad.trim()) { aviso('Escribe tu nombre artístico y tu ciudad.', true); return; }
    conCarga(f.querySelector('[type=submit]'), async () => {
      const r = await api('/api/perfil', datos);
      S.cuenta = r.cuenta; S.perfil = r.cuenta.perfil;
      // El país pudo cambiar con la ciudad: se vuelve a leer qué idiomas le tocan
      const e = await api('/api/estado'); S.idiomas = e; pintarIdiomas();
      if (e.idioma !== I18N.idioma) { aviso('Perfil guardado.'); return I18N.poner(e.idioma); }
      llenarPerfil(); pintarCuenta();
      $('[data-perfil-estado]').textContent = `Guardado. Centro del rango: ${S.perfil.geo.nombre}.`;
      $('[data-ciudad]').textContent = S.perfil.ciudad.split(',')[0];
      $('#km').value = S.perfil.rango; pintarKm();
      aviso('Perfil guardado.');
      buscar(null, true);
    });
  });
  $('[data-foto-input]').addEventListener('change', async (ev) => {
    const archivo = ev.target.files[0]; ev.target.value = '';
    if (!archivo) return;
    if (!/^image\/(jpeg|png|webp)$/.test(archivo.type)) return aviso('La foto debe ser JPG, PNG o WebP.', true);
    if (archivo.size > 5e6) return aviso('La foto pesa más de 5 MB. Usa una más liviana.', true);
    const fd = new FormData(); fd.append('foto', archivo);
    $('[data-foto-txt]').textContent = 'Subiendo…';
    try {
      const r = await fetch('/api/foto', { method: 'POST', body: fd });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'No se pudo subir la foto.');
      S.cuenta = j.cuenta; pintarCuenta(); pintarTarjeta(S.perfil); aviso('Foto actualizada.');
    } catch (e) { aviso(e.message, true); pintarTarjeta(S.perfil); }
  });
  $('[data-form-clave]').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const f = ev.currentTarget, d = Object.fromEntries(new FormData(f).entries());
    if (d.nueva.length < 8) return aviso('La nueva contraseña debe tener al menos 8 caracteres.', true);
    conCarga(f.querySelector('[type=submit]'), async () => { await api('/api/clave', d); f.reset(); aviso('Contraseña cambiada.'); });
  });

  // ---------- buscar
  const pintarKm = () => { $('[data-km-out]').textContent = $('#km').value + ' km'; };
  $('#km').addEventListener('input', () => { pintarKm(); pintar(); });
  $('#km').addEventListener('change', () => buscar());
  $('[data-buscar]').addEventListener('click', (e) => buscar(e.currentTarget));
  $$('.filtros input, [data-solo-contacto]').forEach(i => i.addEventListener('change', pintar));
  $('[data-filtro-texto]').addEventListener('input', pintar);

  let pedidoActual = 0;
  // Trae los lugares del rango desde la base (al instante). silencioso = refresco automático sin avisos.
  async function buscar(btn = $('[data-buscar]'), silencioso = false) {
    if (!S.perfil) return ir('perfil');
    const n = ++pedidoActual;
    if (!silencioso) rastreo.empezar(true);
    const correr = async () => {
      const r = await api('/api/lugares?km=' + $('#km').value);
      if (n !== pedidoActual) return;
      S.lugares = r.lugares; S.centro = r.centro;
      if (!silencioso) rastreo.pedido = false;
      pintarMotor(r.motor);
      pintar();
    };
    if (silencioso) return correr().catch(() => {});
    try { await conCarga(btn, correr); } finally { if (n === pedidoActual) { rastreo.pedido = false; rastreo.revisar(); } }
  }

  // ---------- rastreo: mientras se buscan lugares, un radar con cuántos van y cuánto tiempo lleva
  const rastreo = (() => {
    const caja = $('[data-rastreo]');
    const R = { activo: false, pedido: false, t0: 0, base: 0, mostrado: 0, reloj: null, cierre: null };
    const mmss = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
    const tick = () => { $('[data-rastreo-t]').textContent = mmss(Date.now() - R.t0); };
    // el número sube contando, no salta
    function contar(hasta) {
      const dd = $('[data-rastreo-n]'), desde = R.mostrado, t0 = performance.now();
      if (hasta === desde) { dd.textContent = hasta; return; }
      if (hasta > desde) { dd.classList.toggle('sube', false); void dd.offsetWidth; dd.classList.toggle('sube', true); }
      R.mostrado = hasta;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) { dd.textContent = hasta; return; }
      const paso = (t) => {
        if (R.mostrado !== hasta) return;
        const k = Math.min(1, (t - t0) / 700);
        dd.textContent = Math.round(desde + (hasta - desde) * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(paso);
      };
      requestAnimationFrame(paso);
    }
    function actualizar() {
      if (!R.activo) return;
      const n = S.lugares.length;
      contar(n);
      $('[data-rastreo-nuevos]').textContent = '+' + Math.max(0, n - R.base);
      const m = S.motor;
      $('[data-rastreo-tarea]').textContent = R.pedido ? 'Trayendo los lugares de tu base…' : (m && m.activo && m.trabajando ? (m.tarea || '') : '');
    }
    function empezar(pedido = false) {
      if (pedido) R.pedido = true;
      clearTimeout(R.cierre);
      if (R.activo) { caja.classList.toggle('listo', false); actualizar(); return; }
      Object.assign(R, { activo: true, t0: Date.now(), base: S.lugares.length, mostrado: S.lugares.length });
      $('[data-rastreo-n]').textContent = R.mostrado;
      $('[data-rastreo-estado]').textContent = 'Rastreando lugares en tu rango…';
      caja.classList.toggle('listo', false); caja.classList.toggle('sale', false); caja.hidden = false;
      tick(); R.reloj = setInterval(tick, 1000);
      actualizar();
    }
    function terminar() {
      if (!R.activo) return;
      R.activo = false; clearInterval(R.reloj); tick();
      const n = S.lugares.length, nuevos = Math.max(0, n - R.base);
      contar(n);
      $('[data-rastreo-tarea]').textContent = '';
      $('[data-rastreo-estado]').textContent = `Listo: ${n} lugares en ${mmss(Date.now() - R.t0)}` + (nuevos ? ` · ${nuevos} nuevos` : '');
      caja.classList.toggle('listo', true);
      R.cierre = setTimeout(() => {
        caja.classList.toggle('sale', true);
        setTimeout(() => { if (!R.activo) caja.hidden = true; caja.classList.toggle('sale', false); }, 450);
      }, 5000);
    }
    // ¿sigue buscando? el motor trabajando o un pedido del DJ en camino
    function revisar() {
      const m = S.motor, ocupado = R.pedido || (m && m.activo && m.trabajando);
      if (ocupado) empezar(); else terminar();
      actualizar();
    }
    return { empezar, revisar, actualizar, get activo() { return R.activo; }, get pedido() { return R.pedido; }, set pedido(v) { R.pedido = v; } };
  })();

  // ---------- el motor que llena la base
  let firma = '';
  function pintarMotor(m) {
    if (!m) return;
    S.motor = m;
    $('[data-motor]').classList.toggle('vivo', m.activo && m.trabajando);
    $('[data-motor-pausa]').textContent = m.activo ? 'Pausar' : 'Reanudar';
    $('[data-motor-tarea]').textContent = m.activo ? (m.tarea || 'Preparando…') : 'En pausa. No busca nada nuevo.';
    const b = m.base;
    $('[data-motor-num]').innerHTML = [[b.lugares, 'lugares'], [b.conContacto, 'con contacto'], [b.conCorreo, 'con correo']]
      .map(([v, t]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join('');
    const f = m.fuentes;
    const faltan = [!f.google && 'Google Maps', !f.ia && 'IA'].filter(Boolean);
    $('[data-motor-fuentes]').textContent = `Fuentes: mapa abierto, webs de los lugares${f.google ? `, Google Maps (${m.hoy.google}/${m.hoy.googleMax} hoy)` : ''}${f.ia ? `, IA en la web (${m.hoy.ia}/${m.hoy.iaMax} hoy)` : ''}.`
      + (faltan.length ? ` Sin ${faltan.join(' ni ')}: faltan sus claves en .env.` : '');
    $('[data-motor-log]').innerHTML = m.bitacora.map(x => `<li><small>${new Date(x.ts).toLocaleTimeString(I18N.idioma, { hour: '2-digit', minute: '2-digit' })}</small>${esc(x.texto)}</li>`).join('') || '<li>Todavía nada.</li>';
    $('[data-motor-consultas]').innerHTML = m.consultas.length ? '<h4>Búsquedas que mejor rinden</h4><ul>' + m.consultas.map(c =>
      `<li>${esc(c.texto)} <small>${esc(c.fuente)} · ${c.nuevos} nuevos · ${c.conContacto} con contacto${c.respuestas ? ` · ${c.respuestas} respuestas` : ''}</small></li>`).join('') + '</ul>' : '';
    // Si la base creció, la lista se refresca sola
    const nueva = `${b.lugares}|${b.conContacto}|${b.conCorreo}|${b.rastreados}`;
    if (firma && nueva !== firma && !$('#v-buscar').hidden) buscar(null, true);
    firma = nueva;
    rastreo.revisar();
  }
  let vigilando = false;
  function vigilarMotor() {
    if (vigilando) return; vigilando = true;
    // cada 5 s; cada 2 s mientras rastrea, para que el conteo se vea avanzar
    const vuelta = async () => {
      if (!document.hidden && !$('#v-buscar').hidden) { try { pintarMotor(await api('/api/motor')); } catch {} }
      setTimeout(vuelta, rastreo.activo ? 2000 : 5000);
    };
    setTimeout(vuelta, 2000);
  }
  $('[data-motor-pausa]').addEventListener('click', (e) => conCarga(e.currentTarget, async () => pintarMotor(await api('/api/motor', { activo: !S.motor?.activo }))));
  $('[data-orden]').addEventListener('change', pintar);

  function filtrados() {
    const km = +$('#km').value;
    const tipos = new Set($$('.filtros input[value]:checked').map(i => i.value));
    if (tipos.has('agencia')) { tipos.add('manager'); tipos.add('colectivo'); }
    const solo = $('[data-solo-contacto]').checked;
    const q = $('[data-filtro-texto]').value.trim().toLowerCase();
    return S.lugares.filter(l => (l.km == null || l.km <= km) && tipos.has(l.tipo) && l.estado !== 'descartado'
      && (!solo || l.contacto?.email || l.contacto?.telefono || l.contacto?.instagram)
      && (!q || `${l.nombre} ${l.zona || ''} ${l.generos || ''}`.toLowerCase().includes(q)))
      .sort(ORDEN[$('[data-orden]').value] || ORDEN.puntaje);
  }
  const ORDEN = {
    puntaje: (a, b) => b.puntaje - a.puntaje,
    km: (a, b) => (a.km ?? 999) - (b.km ?? 999),
    contacto: (a, b) => (!!b.contacto?.email - !!a.contacto?.email) || b.puntaje - a.puntaje,
  };

  const vistos = new Set();
  function pintar() {
    const lista = filtrados();
    const km = +$('#km').value;
    const total = S.lugares.length;
    const conMail = lista.filter(l => l.contacto?.email).length;
    $('[data-conteo]').innerHTML = total
      ? `<b>${lista.length} lugares</b> a ${km} km o menos de ${esc(S.perfil.ciudad.split(',')[0])} · ${conMail} con correo${lista.length < total ? ` · ${total - lista.length} ocultos por filtros` : ''}`
      : 'Tu base todavía está vacía en este rango. El buscador ya está trabajando: los lugares aparecen aquí solos.';
    const av = $('[data-aviso]');
    av.hidden = !(total && !conMail);
    av.textContent = 'Todavía ninguno tiene correo. El buscador está leyendo sus webs; mientras, escríbeles por WhatsApp o Instagram.';
    $('[data-lista]').innerHTML = lista.map(tarjeta).join('');
    // las que no estaban antes entran suaves (no en la primera carga, para no animar toda la lista)
    let k = 0;
    $$('[data-lista] > .lugar').forEach(li => {
      const id = li.dataset.id;
      if (vistos.size && !vistos.has(id) && k < 12) { li.classList.add('aparece'); li.style.setProperty('--retraso', (k++ * 60) + 'ms'); }
      vistos.add(id);
    });
    rastreo.actualizar();
    const conCorreo = lista.filter(l => l.contacto?.email && !['enviado', 'respondio', 'fecha', 'no'].includes(l.estado));
    $('[data-elegir-todos]').textContent = `Elegir todos los que tienen correo (${conCorreo.length})`;
    $('[data-elegir-todos]').disabled = !conCorreo.length;
    pintarBarra();
    try { pintarMapa(lista, km); } catch (e) { console.error('Mapa:', e); }
  }

  // ---------- mapa real (Leaflet + teselas de OpenStreetMap, oscurecidas con CSS para la estética del panel)
  let mapa = null, capaRango = null, capaPuntos = null, casa = null, encuadre = '';
  const COLOR = { club: '#5ab9fc', bar: '#8fe3b8', sala: '#b5c7dc', evento: '#f6c76b', agencia: '#f39a8f', manager: '#f39a8f', colectivo: '#f39a8f' };
  function pintarMapa(lista, km) {
    if (!window.L || !S.perfil?.geo) return;
    const c = [S.perfil.geo.lat, S.perfil.geo.lon];
    if (!mapa) {
      mapa = L.map($('[data-mapa]'), { zoomControl: true, worldCopyJump: true, minZoom: 2, zoomSnap: 0.25, scrollWheelZoom: false }).setView(c, 8);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(mapa);
      mapa.attributionControl.setPrefix(false);
      mapa.on('click focus', () => mapa.scrollWheelZoom.enable());
      mapa.on('mouseout blur', () => mapa.scrollWheelZoom.disable());
      capaPuntos = L.layerGroup().addTo(mapa);
      // Si el mapa nace oculto o cambia de tamaño (pestañas, celular), se recalcula y se vuelve a encuadrar
      // Si cambia de tamaño (pestañas, celular, girar la pantalla) se vuelve a encuadrar, salvo que el DJ ya lo haya movido
      $('[data-mapa]').addEventListener('pointerdown', () => { mapa._tocado = true; });
      new ResizeObserver(() => { mapa.invalidateSize(); if (!mapa._tocado) { encuadre = ''; pintar(); } }).observe($('[data-mapa]'));
    }
    mapa.invalidateSize();
    capaRango?.remove();
    capaRango = L.circle(c, { radius: km * 1000, color: '#5ab9fc', weight: 1.5, opacity: .8, fillColor: '#5ab9fc', fillOpacity: .06, dashArray: '4 6', interactive: false }).addTo(mapa);
    if (!casa) casa = L.circleMarker(c, { radius: 8, color: '#0a0d14', weight: 3, fillColor: '#5ab9fc', fillOpacity: 1 }).addTo(mapa).bindTooltip('Tú: ' + S.perfil.ciudad.split(',')[0], { direction: 'top' });
    else casa.setLatLng(c);
    // Encuadra el rango solo cuando cambia (si el DJ movió el mapa, no se lo movemos en cada refresco)
    const clave = `${c}|${km}`;
    const tam = mapa.getSize();
    if (clave !== encuadre && tam.x > 0 && tam.y > 0) {
      const primera = !encuadre; encuadre = clave;
      const dLat = km / 111.32, dLon = Math.min(179, km / (111.32 * Math.max(0.2, Math.cos(c[0] * Math.PI / 180))));
      mapa.fitBounds([[c[0] - dLat, c[1] - dLon], [c[0] + dLat, c[1] + dLon]], { padding: [16, 16], animate: !primera });
    }
    capaPuntos.clearLayers();
    for (const l of lista) {
      if (l.lat == null) continue;
      const activo = S.activo === l.id;
      L.circleMarker([l.lat, l.lon], {
        radius: activo ? 10 : l.puntaje >= 60 ? 7 : 5, color: activo ? '#ffffff' : '#0a0d14', weight: activo ? 3 : 1.5,
        fillColor: COLOR[l.tipo] || '#b5c7dc', fillOpacity: l.aprox ? .45 : .95, dashArray: l.aprox ? '2 3' : null,
      }).bindTooltip(`<b>${esc(l.nombre)}</b><br>${esc(TIPO[l.tipo] || l.tipo)} · ${l.km ?? '?'} km · ${l.puntaje}/100`, { direction: 'top', offset: [0, -6] })
        .on('click', () => {
          S.activo = l.id; pintar();
          document.querySelector(`.lugar[data-id="${CSS.escape(l.id)}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }).addTo(capaPuntos);
    }
  }
  // Al elegir un lugar en la lista, el mapa va hacia él
  function volarA(id) {
    const l = S.lugares.find(x => x.id === id);
    if (mapa && l?.lat != null) mapa._tocado = true, mapa.flyTo([l.lat, l.lon], Math.max(mapa.getZoom(), 14), { duration: .6 });
  }

  function tarjeta(l) {
    const c = l.contacto || {};
    const tel = (c.telefono || '').replace(/[^\d+]/g, '');
    const chips = [
      c.email && `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>`,
      tel && `<a href="https://wa.me/${esc(tel.replace('+', ''))}" target="_blank" rel="noopener">WhatsApp ${esc(c.telefono)}</a>`,
      url(c.instagram) && `<a href="${esc(c.instagram)}" target="_blank" rel="noopener">Instagram</a>`,
      url(c.web) && `<a href="${esc(c.web)}" target="_blank" rel="noopener">Web</a>`,
      url(c.facebook) && `<a href="${esc(c.facebook)}" target="_blank" rel="noopener">Facebook</a>`,
      url(c.tiktok) && `<a href="${esc(c.tiktok)}" target="_blank" rel="noopener">TikTok</a>`,
      url(c.linktree) && `<a href="${esc(c.linktree)}" target="_blank" rel="noopener">Linktree</a>`,
      url(l.mapa) && `<a href="${esc(l.mapa)}" target="_blank" rel="noopener">Mapa</a>`,
      url(l.enlace) && `<a href="${esc(l.enlace)}" target="_blank" rel="noopener">Fuente</a>`,
    ].filter(Boolean);
    const sinContacto = !c.email && !tel && !url(c.instagram);
    const elegido = S.elegidos.has(l.id);
    return `<li class="lugar ${S.activo === l.id ? 'activo' : ''} ${elegido ? 'elegido' : ''}" data-id="${esc(l.id)}">
      <i class="k-${esc(l.tipo)}" aria-hidden="true"></i>
      <div><h3>${esc(l.nombre)}</h3>
        <div class="meta">${esc(TIPO[l.tipo] || l.tipo)}${l.zona ? ' · ' + esc(l.zona) : ''}${l.km != null ? ' · ' + l.km + ' km' : ''}${l.rating ? ` · ${l.rating}★ (${l.resenas})` : ''}${l.fecha ? ' · ' + esc(l.fecha) : ''}${l.generos ? ' · ' + esc(l.generos) : ''}</div>
        ${l.descripcion ? `<p class="desc">${esc(sinEntidades(l.descripcion))}</p>` : ''}
        ${l.razones?.length ? `<div class="razones">${l.razones.map(r => `<span class="${/no respondieron|pone |cerrado/.test(r) ? 'menos' : ''}">${esc(r)}</span>`).join('')}</div>` : ''}
        <div class="contactos">${chips.join('')}${sinContacto ? `<span class="sin">${l.rastreado || !url(c.web) ? 'Sin contacto público' : 'Leyendo su web…'}</span>` : ''}</div>
        ${l.fuentes?.length ? `<div class="fuentes">Datos de: ${esc(l.fuentes.join(', '))}${l.aprox ? ' · ubicación aproximada' : ''}</div>` : ''}
      </div>
      <div class="lugar-der"><span class="nota-p" title="Qué tan buen objetivo es para ti (0 a 100)"><b>${l.puntaje ?? '–'}</b>/100</span>
      <span class="estado e-${esc(l.estado || 'nuevo')}">${ESTADO[l.estado] || 'Nuevo'}</span>
      ${c.email ? `<label class="elegir"><input type="checkbox" data-elegir ${elegido ? 'checked' : ''}> Elegir</label>` : ''}</div>
      <div class="acc">
        <button type="button" class="btn btn--sm ${c.email ? 'btn--pri' : ''}" data-escribir="correo">Escribir correo</button>
        ${tel ? '<button type="button" class="btn btn--sm" data-escribir="whatsapp">Mensaje de WhatsApp</button>' : ''}
        ${url(c.instagram) ? '<button type="button" class="btn btn--sm" data-escribir="instagram">Mensaje de Instagram</button>' : ''}
        ${!c.email && (S.ia || (url(c.web) && !l.rastreado)) ? '<button type="button" class="btn btn--sm" data-contacto>Buscar su contacto</button>' : ''}
        <button type="button" class="btn btn--sm" data-descartar>Descartar</button>
      </div>
    </li>`;
  }

  $('[data-lista]').addEventListener('click', (ev) => {
    const li = ev.target.closest('.lugar'); if (!li) return;
    if (ev.target.closest('.elegir')) return;
    const id = li.dataset.id, btn = ev.target.closest('button');
    if (!btn) { if (ev.target.closest('a')) return; S.activo = id; pintar(); volarA(id); return; }
    if (btn.dataset.escribir) return conCarga(btn, async () => {
      const r = await api('/api/borrador', { lugarId: id, canal: btn.dataset.escribir });
      S.msgActivo = r.mensaje.id;
      aviso(r.mensaje.autor === 'ia' ? 'Borrador escrito con IA. Revísalo antes de enviar.' : 'Borrador listo. Revísalo antes de enviar.');
      contarBorradores(); ir('mensajes');
    });
    if ('contacto' in btn.dataset) return conCarga(btn, async () => {
      const r = await api('/api/contacto', { id });
      Object.assign(S.lugares.find(l => l.id === id), r.lugar);
      pintar(); aviso('Contacto actualizado.');
    });
    if ('descartar' in btn.dataset) return conCarga(btn, async () => {
      await api(`/api/lugares/${id}/estado`, { estado: 'descartado' });
      S.lugares.find(l => l.id === id).estado = 'descartado'; pintar();
    });
  });
  $$('[data-web]').forEach(b => b.addEventListener('click', () => conCarga(b, async () => {
    aviso('Buscando en la web. Puede tardar un minuto…');
    const r = await api('/api/web', { que: b.dataset.web, km: $('#km').value });
    S.lugares = r.lugares;
    pintar(); aviso(`${r.encontrados} resultados en la web, ${r.nuevos} nuevos en tu base.`);
  })));

  // ---------- elegir varios lugares y mandarles el mismo mensaje
  function pintarBarra() {
    for (const id of S.elegidos) if (!S.lugares.some(l => l.id === id && l.contacto?.email)) S.elegidos.delete(id);
    const n = S.elegidos.size;
    $('[data-barra-lote]').hidden = !n;
    $('[data-n-elegidos]').textContent = n === 1 ? '1 lugar elegido' : `${n} lugares elegidos`;
    $('[data-abrir-lote]').textContent = n === 1 ? 'Escribirle' : `Escribir a los ${n}`;
  }
  $('[data-lista]').addEventListener('change', (ev) => {
    if (!ev.target.matches('[data-elegir]')) return;
    const li = ev.target.closest('.lugar'), id = li.dataset.id;
    ev.target.checked ? S.elegidos.add(id) : S.elegidos.delete(id);
    li.classList.toggle('elegido', ev.target.checked);
    pintarBarra();
  });
  $('[data-elegir-todos]').addEventListener('click', () => {
    filtrados().filter(l => l.contacto?.email && !['enviado', 'respondio', 'fecha', 'no'].includes(l.estado)).forEach(l => S.elegidos.add(l.id));
    pintar();
  });
  $('[data-quitar-eleccion]').addEventListener('click', () => { S.elegidos.clear(); pintar(); });

  const dlg = $('[data-lote]'), fLote = $('[data-lote-form]');
  const elegidosLista = () => [...S.elegidos].map(id => S.lugares.find(l => l.id === id)).filter(Boolean);
  function pintarDestinos() {
    const ls = elegidosLista();
    $('[data-lote-tit]').textContent = ls.length === 1 ? `Mensaje para ${ls[0].nombre}` : `Mismo mensaje para ${ls.length} lugares`;
    $('[data-destinos]').innerHTML = ls.map(l => `<li>${esc(l.nombre)} <small>${esc(l.contacto.email)}</small><button type="button" data-sacar="${esc(l.id)}" aria-label="Quitar ${esc(l.nombre)}">×</button></li>`).join('');
    const b = $('[data-lote-enviar]');
    b.textContent = S.correo ? (ls.length === 1 ? 'Enviar' : `Enviar a los ${ls.length}`) : 'Conecta tu correo para enviar';
    pintarPrevia();
  }
  function pintarPrevia() {
    const l = elegidosLista()[0]; if (!l) return;
    const poner = (t) => esc(t).replaceAll('{lugar}', `<b>${esc(l.nombre)}</b>`).replaceAll('{zona}', `<b>${esc(l.zona || S.perfil.ciudad.split(',')[0])}</b>`);
    $('[data-previa-tit]').textContent = `Vista previa: así le llega a ${l.nombre}`;
    $('[data-previa]').innerHTML = `<b>Asunto:</b> ${poner(fLote.elements.asunto.value)}\n\n${poner(fLote.elements.cuerpo.value)}`;
  }
  fLote.addEventListener('input', pintarPrevia);
  $('[data-destinos]').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-sacar]'); if (!b) return;
    S.elegidos.delete(b.dataset.sacar); pintar();
    if (!S.elegidos.size) return dlg.close();
    pintarDestinos();
  });
  // Texto base en un idioma. Si el DJ ya lo editó, se pregunta antes de reemplazarlo.
  async function textoBase(idioma) {
    const f = fLote.elements;
    if (S.base && (f.asunto.value !== S.base.asunto || f.cuerpo.value !== S.base.cuerpo) && f.cuerpo.value.trim()
      && !confirm(I18N.t('¿Cambiar el texto por la plantilla en este idioma? Se pierden tus cambios.'))) return false;
    S.base = await api('/api/lote/base', { idioma });
    f.asunto.value = S.base.asunto; f.cuerpo.value = S.base.cuerpo;
    pintarPrevia(); return true;
  }
  $('[data-lote-idioma]').addEventListener('change', (ev) => conCarga(null, async () => {
    if (!(await textoBase(ev.target.value))) ev.target.value = S.base?.idioma || ev.target.value;
  }));
  $('[data-abrir-lote]').addEventListener('click', (ev) => conCarga(ev.currentTarget, async () => {
    if (!fLote.elements.cuerpo.value.trim()) {
      $('[data-lote-idioma]').value = S.idiomas.idiomaMensajes;
      await textoBase(S.idiomas.idiomaMensajes);
    }
    $('[data-lote-escribir]').hidden = false; $('[data-lote-progreso]').hidden = true; $('[data-lote-error]').textContent = '';
    $('[data-lote-desde]').innerHTML = S.correo
      ? `Sale desde tu correo <b>${esc(S.correoDj || '')}</b>. Los clubs te responden ahí.`
      : 'Todavía no conectaste tu correo. Puedes guardar los borradores ahora y enviarlos cuando lo conectes en <b>Perfil</b>.';
    pintarDestinos();
    dlg.showModal();
  }));
  async function crearLote(enviar) {
    const ls = elegidosLista(), err = $('[data-lote-error]');
    err.textContent = '';
    const asunto = fLote.elements.asunto.value.trim(), cuerpo = fLote.elements.cuerpo.value.trim();
    if (!asunto || !cuerpo) { err.textContent = 'Escribe el asunto y el mensaje.'; return; }
    if (enviar && !confirm(`¿Enviar ${ls.length === 1 ? 'este correo' : `${ls.length} correos`} desde ${S.correoDj}?\n\n${ls.map(l => `· ${l.nombre} (${l.contacto.email})`).join('\n')}\n\nCada club recibe su propio correo.`)) return;
    const r = await api('/api/lote', { lugarIds: ls.map(l => l.id), asunto, cuerpo, enviar, aprobado: enviar });
    S.elegidos.clear(); pintar(); contarBorradores();
    const omit = r.omitidos.map(o => `<li>${esc(o.nombre)}: ${esc(o.razon)}</li>`).join('');
    if (!enviar) {
      dlg.close();
      aviso(`${r.creados} borradores listos en Mensajes.${r.omitidos.length ? ` ${r.omitidos.length} no se crearon (ya les escribiste o no tienen correo).` : ''}`);
      S.msgActivo = null; return ir('mensajes');
    }
    $('[data-lote-escribir]').hidden = true; $('[data-lote-progreso]').hidden = false;
    $('[data-omitidos]').innerHTML = (omit ? `<li><b>No se enviaron:</b></li>${omit}` : '')
      + (r.cola?.fuera ? `<li>${r.cola.fuera} quedaron como borrador: llegaste al tope de ${r.envios.limite} correos por día.</li>` : '');
    if (!r.creados) { $('[data-progreso-txt]').textContent = 'No había ningún correo nuevo para enviar.'; return; }
    vigilarEnvios();
  }
  $('[data-lote-enviar]').addEventListener('click', (ev) => {
    if (!S.correo) { dlg.close(); ir('perfil'); $('[data-form-correo]').scrollIntoView({ behavior: 'smooth' }); return; }
    conCarga(ev.currentTarget, () => crearLote(true).catch(e => { $('[data-lote-error]').textContent = e.message; }));
  });
  $('[data-lote-guardar]').addEventListener('click', (ev) => conCarga(ev.currentTarget, () => crearLote(false).catch(e => { $('[data-lote-error]').textContent = e.message; })));
  $('[data-lote-parar]').addEventListener('click', (ev) => conCarga(ev.currentTarget, async () => { pintarEnvios(await api('/api/envios/parar', {})); aviso('Envío detenido. Lo que faltaba quedó como borrador.'); }));
  $('[data-ver-mensajes]').addEventListener('click', () => { dlg.close(); S.msgActivo = null; ir('mensajes'); });

  let relojEnvios = null;
  function pintarEnvios(e) {
    const hechos = e.enviados + e.fallidos;
    $('[data-barra]').style.width = (e.total ? Math.round(hechos / e.total * 100) : 0) + '%';
    const seg = e.siguiente ? Math.max(0, Math.round((e.siguiente - Date.now()) / 1000)) : 0;
    $('[data-progreso-txt]').innerHTML = e.activo
      ? `<b>Enviados ${e.enviados} de ${e.total}</b>${e.fallidos ? ` · ${e.fallidos} con error` : ''} · ${e.actual ? `enviando a ${esc(e.actual)}…` : seg ? `el siguiente en ${seg} s` : 'preparando…'}`
      : `<b>Listo: ${e.enviados} de ${e.total} enviados</b>${e.fallidos ? ` · ${e.fallidos} con error (quedaron como borrador con el motivo)` : ''}.${e.error ? ` ${esc(e.error)}` : ''} Hoy llevas ${e.enviadosHoy} de ${e.limite}.`;
    $('[data-lote-parar]').hidden = !e.activo;
  }
  function vigilarEnvios() {
    clearInterval(relojEnvios);
    const paso = async () => {
      let e; try { e = await api('/api/envios'); } catch { return; }
      pintarEnvios(e);
      if (!e.activo) {
        clearInterval(relojEnvios); relojEnvios = null;
        if (!dlg.open) aviso(`Envío terminado: ${e.enviados} correos enviados${e.fallidos ? `, ${e.fallidos} con error` : ''}.`, !!e.fallidos);
        buscar(null, true); if (!$('#v-mensajes').hidden) cargarMensajes();
      }
    };
    paso(); relojEnvios = setInterval(paso, 1000);
  }

  // ---------- conectar el correo propio (Perfil)
  const fCorreo = $('[data-form-correo]');
  async function cargarCorreo() {
    const r = await api('/api/correo');
    S.correo = r.conectado; S.correoDj = r.usuario; S.proveedores = r.proveedores;
    const sel = fCorreo.elements.proveedor;
    if (!sel.options.length) sel.innerHTML = Object.entries(r.proveedores).map(([k, p]) => `<option value="${k}">${esc(p.nombre)}</option>`).join('');
    sel.value = r.proveedor;
    fCorreo.elements.usuario.value = r.usuario || r.sugerido || '';
    fCorreo.elements.host.value = r.host || ''; fCorreo.elements.port.value = r.port || '';
    fCorreo.elements.clave.value = '';
    fCorreo.elements.clave.placeholder = r.conectado ? 'Guardada. Escribe otra solo si la cambiaste.' : 'xxxx xxxx xxxx xxxx';
    const est = $('[data-correo-estado]');
    est.textContent = r.conectado ? 'Conectado' : 'Sin conectar'; est.className = 'estado ' + (r.conectado ? 'e-conectado' : '');
    $('[data-conectar]').textContent = r.conectado ? 'Guardar cambios' : 'Conectar mi correo';
    $('[data-correo-prueba]').hidden = $('[data-correo-quitar]').hidden = !r.conectado;
    $('[data-correo-msg]').textContent = r.conectado ? `Las propuestas salen desde ${r.usuario}. Hoy llevas ${r.enviadosHoy} de ${r.limite} correos.` : '';
    ayudaProveedor();
    if (r.activo) vigilarEnvios();
  }
  function ayudaProveedor() {
    const k = fCorreo.elements.proveedor.value, p = S.proveedores?.[k];
    $$('[data-solo-otro]').forEach(x => { x.hidden = k !== 'otro'; });
    $('[data-ayuda-clave]').innerHTML = !p ? '' : k === 'gmail'
      ? `En Google: activa la verificación en dos pasos y crea la clave en <a href="${p.ayuda}" target="_blank" rel="noopener">Contraseñas de aplicaciones</a>. Son 16 letras.`
      : p.ayuda ? `Créala en la seguridad de tu cuenta de ${esc(p.nombre)}: <a href="${p.ayuda}" target="_blank" rel="noopener">abrir</a>.`
      : 'Usa los datos SMTP que te da tu proveedor o tu hosting.';
  }
  fCorreo.elements.proveedor.addEventListener('change', ayudaProveedor);
  fCorreo.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(fCorreo).entries());
    const msg = $('[data-correo-msg]');
    conCarga($('[data-conectar]'), async () => {
      msg.textContent = 'Probando la conexión con tu correo…';
      try { await api('/api/correo', d); } catch (e) { msg.textContent = e.message; aviso(e.message, true); return; }
      await cargarCorreo(); aviso('Correo conectado. Ya puedes enviar desde la app.');
    });
  });
  $('[data-correo-prueba]').addEventListener('click', (ev) => conCarga(ev.currentTarget, async () => {
    const r = await api('/api/correo/prueba', {}); aviso(`Prueba enviada a ${r.para}. Revisa tu bandeja.`);
  }));
  $('[data-correo-quitar]').addEventListener('click', (ev) => {
    if (!confirm('¿Desconectar tu correo? La app deja de enviar por ti hasta que lo conectes otra vez.')) return;
    conCarga(ev.currentTarget, async () => { await api('/api/correo/quitar', {}); await cargarCorreo(); aviso('Correo desconectado.'); });
  });

  // ---------- mensajes
  async function cargarMensajes() {
    const r = await api('/api/mensajes');
    S.mensajes = r.mensajes;
    contarBorradores();
    $('[data-bandeja]').innerHTML = S.mensajes.length ? S.mensajes.map(m => `<li><button type="button" data-msg="${esc(m.id)}" aria-current="${m.id === S.msgActivo}">
      <b>${esc(m.lugarNombre)}</b><small>${esc({ correo: 'Correo', whatsapp: 'WhatsApp', instagram: 'Instagram' }[m.canal])} · ${ESTADO[m.estado] || m.estado}</small></button></li>`).join('')
      : '<li class="t-small">Todavía no hay mensajes.</li>';
    if (!S.msgActivo && S.mensajes[0]) S.msgActivo = S.mensajes[0].id;
    editor();
  }
  function contarBorradores() {
    const n = S.mensajes.filter(m => m.estado === 'borrador').length;
    const b = $('[data-n-borradores]'); b.hidden = !n; b.textContent = n;
  }
  $('[data-bandeja]').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-msg]'); if (!b) return;
    S.msgActivo = b.dataset.msg; cargarMensajes();
  });

  function editor() {
    const m = S.mensajes.find(x => x.id === S.msgActivo);
    const ed = $('[data-editor]');
    if (!m) { ed.innerHTML = '<p class="vacio">Elige un lugar en <b>Buscar</b> y pulsa “Escribir”. El borrador aparece aquí para que lo revises.</p>'; return; }
    const borrador = m.estado === 'borrador';
    const etiquetaPara = { correo: 'Para (correo)', whatsapp: 'Para (número de WhatsApp)', instagram: 'Para (perfil de Instagram)' }[m.canal];
    ed.innerHTML = `
      <div class="fila"><h2 style="margin:0">${esc(m.lugarNombre)}</h2><span class="estado e-${esc(m.estado)} derecha">${ESTADO[m.estado]}</span></div>
      <p class="nota">${m.autor === 'ia' ? 'Escrito con IA a partir de tu perfil.' : m.autor === 'lote' ? 'Mensaje para varios lugares.' : 'Escrito con la plantilla.'} ${borrador ? 'Nada se envía hasta que pulses el botón de enviar.' : 'Enviado el ' + new Date(m.enviado || m.creado).toLocaleString(I18N.idioma) + '.'}</p>
      ${m.error && borrador ? `<p class="error-msg">${esc(m.error)}</p>` : ''}
      ${m.estado === 'en_cola' ? '<p class="nota">En la cola de envío: sale en unos segundos desde tu correo.</p>' : ''}
      <label>${etiquetaPara}<input data-f="para" value="${esc(m.para)}" ${borrador ? '' : 'readonly'}></label>
      ${m.canal === 'correo' ? `<label>Asunto<input data-f="asunto" value="${esc(m.asunto)}" ${borrador ? '' : 'readonly'}></label>` : ''}
      <label>Mensaje<textarea data-f="cuerpo" ${borrador ? '' : 'readonly'}>${esc(m.cuerpo)}</textarea></label>
      ${borrador ? botonesBorrador(m) : m.estado === 'en_cola' ? '' : botonesEnviado(m)}`;
  }

  function botonesBorrador(m) {
    const enviar = m.canal === 'correo' && S.correo
      ? '<button type="button" class="btn btn--pri" data-accion="enviar">Aprobar y enviar</button>'
      : `<button type="button" class="btn btn--pri" data-accion="abrir">${m.canal === 'correo' ? 'Abrir en mi correo' : m.canal === 'whatsapp' ? 'Abrir WhatsApp' : 'Copiar y abrir Instagram'}</button>
         <button type="button" class="btn" data-accion="marcar">Ya lo envié</button>
         ${m.canal === 'correo' ? '<button type="button" class="btn" data-accion="conectar">Conectar mi correo para enviar directo</button>' : ''}`;
    return `<div class="fila">${enviar}<button type="button" class="btn" data-accion="guardar">Guardar cambios</button>
      <span class="otra-idioma"><button type="button" class="btn" data-accion="otra">Escribir otra versión</button>
        <select data-idioma-otra aria-label="Reescribir en">${opcionesMsg(m.idioma || S.idiomas?.idiomaMensajes)}</select></span><button type="button" class="btn derecha" data-accion="borrar">Borrar</button></div>`;
  }
  function botonesEnviado(m) {
    return `<div class="fila"><label style="display:flex;gap:10px;align-items:center">¿Qué pasó?
      <select data-f="estado">${['enviado', 'respondio', 'fecha', 'no'].map(e => `<option value="${e}" ${m.estado === e ? 'selected' : ''}>${ESTADO[e]}</option>`).join('')}</select></label></div>`;
  }

  const leerEditor = () => Object.fromEntries($$('[data-editor] [data-f]').map(el => [el.dataset.f, el.value]));
  $('[data-editor]').addEventListener('change', (ev) => {
    if (ev.target.dataset.f !== 'estado') return;
    conCarga(null, async () => { await api(`/api/mensajes/${S.msgActivo}/estado`, { estado: ev.target.value }); aviso('Estado guardado.'); cargarMensajes(); });
  });
  $('[data-editor]').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-accion]'); if (!b) return;
    const m = S.mensajes.find(x => x.id === S.msgActivo);
    const f = leerEditor();
    const guardar = () => api(`/api/mensajes/${m.id}`, { para: f.para, asunto: f.asunto ?? m.asunto, cuerpo: f.cuerpo });
    const acc = b.dataset.accion;
    if (acc === 'conectar') { ir('perfil'); return $('[data-form-correo]').scrollIntoView({ behavior: 'smooth' }); }
    if (acc === 'guardar') return conCarga(b, async () => { await guardar(); aviso('Cambios guardados.'); cargarMensajes(); });
    if (acc === 'borrar') return conCarga(b, async () => { await api(`/api/mensajes/${m.id}/borrar`, {}); S.msgActivo = null; cargarMensajes(); });
    if (acc === 'otra') return conCarga(b, async () => { const r = await api('/api/borrador', { lugarId: m.lugarId, canal: m.canal, idioma: $('[data-idioma-otra]').value }); S.msgActivo = r.mensaje.id; cargarMensajes(); });
    if (acc === 'enviar') {
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.para)) return aviso('Escribe el correo del destinatario.', true);
      if (!confirm(`¿Enviar este correo a ${f.para} desde ${S.correoDj}?`)) return;
      return conCarga(b, async () => { await guardar(); await api(`/api/mensajes/${m.id}/enviar`, { aprobado: true }); aviso('Correo enviado.'); cargarMensajes(); });
    }
    if (acc === 'abrir') {
      return conCarga(b, async () => {
        await guardar();
        if (m.canal === 'correo') location.href = `mailto:${encodeURIComponent(f.para)}?subject=${encodeURIComponent(f.asunto)}&body=${encodeURIComponent(f.cuerpo)}`;
        else if (m.canal === 'whatsapp') window.open(`https://wa.me/${f.para.replace(/[^\d]/g, '')}?text=${encodeURIComponent(f.cuerpo)}`, '_blank', 'noopener');
        else { await navigator.clipboard?.writeText(f.cuerpo).catch(() => {}); if (url(f.para)) window.open(f.para, '_blank', 'noopener'); aviso('Mensaje copiado. Pégalo en el chat de Instagram.'); }
        aviso('Cuando lo envíes, pulsa “Ya lo envié” para llevar la cuenta.');
      });
    }
    if (acc === 'marcar') return conCarga(b, async () => { await guardar(); await api(`/api/mensajes/${m.id}/enviar`, { aprobado: true, manual: true }); aviso('Marcado como enviado.'); cargarMensajes(); });
  });

  iniciar().catch(e => aviso(e.message, true));
})();
