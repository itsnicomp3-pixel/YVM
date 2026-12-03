// Your Virtual Manager: el buscador por rango de la demo (lugares de ejemplo alrededor de Medellín).
(() => {
  const root = document.querySelector('[data-radar]');
  if (!root) return;
  const input = root.querySelector('[data-radar-input]');
  const out = root.querySelector('[data-radar-out]');
  const list = root.querySelector('[data-radar-list]');
  const count = root.querySelector('[data-radar-count]');
  const dots = root.querySelector('[data-radar-dots]');
  const ring = root.querySelector('.rd-range');
  const filters = [...root.querySelectorAll('.rd-f')];
  const MAX = 700, R = 270, NS = 'http://www.w3.org/2000/svg';

  // km desde Medellín por carretera (aprox.) y rumbo en grados (0 = norte)
  const lugares = [
    { n: 'Rooftop de house', z: 'Laureles', km: 3, a: 280, t: 'club' },
    { n: 'Club de techno', z: 'Provenza', km: 4, a: 150, t: 'club' },
    { n: 'Agencia de booking', z: 'El Poblado', km: 6, a: 120, t: 'manager' },
    { n: 'Bar de vinilos', z: 'Envigado', km: 10, a: 170, t: 'club' },
    { n: 'Discoteca crossover', z: 'Sabaneta', km: 14, a: 195, t: 'club' },
    { n: 'Evento privado', z: 'Llanogrande', km: 35, a: 110, t: 'evento' },
    { n: 'Festival electrónico', z: 'Rionegro', km: 40, a: 90, t: 'evento' },
    { n: 'Fiesta de hacienda', z: 'Santa Fe de Antioquia', km: 58, a: 315, t: 'evento' },
    { n: 'Festival de lago', z: 'Guatapé', km: 80, a: 70, t: 'evento' },
    { n: 'Club de la zona rosa', z: 'Manizales', km: 190, a: 195, t: 'club' },
    { n: 'Mánager de artistas', z: 'Pereira', km: 215, a: 205, t: 'manager' },
    { n: 'Club de house', z: 'Pereira', km: 215, a: 210, t: 'club' },
    { n: 'Productora de eventos', z: 'Bogotá', km: 415, a: 135, t: 'manager' },
    { n: 'Club de techno', z: 'Bogotá', km: 415, a: 140, t: 'club' },
    { n: 'Festival de salsa y electrónica', z: 'Cali', km: 420, a: 205, t: 'evento' },
    { n: 'Beach club', z: 'Cartagena', km: 640, a: 0, t: 'club' },
    { n: 'Agencia de booking', z: 'Cartagena', km: 640, a: 8, t: 'manager' },
  ];
  const tipo = { club: 'Club', evento: 'Evento', manager: 'Mánager' };

  // posición: escala raíz para que lo cercano no quede amontonado en el centro
  const pos = (km, a, range) => {
    const r = Math.sqrt(km / range) * R * 0.94;
    const rad = (a - 90) * Math.PI / 180;
    return [300 + r * Math.cos(rad), 300 + r * Math.sin(rad)];
  };

  const els = lugares.map(l => {
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'rd-dot');
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('r', '8'); c.setAttribute('class', 'k-' + l.t);
    const tx = document.createElementNS(NS, 'text');
    tx.textContent = l.z; tx.setAttribute('dy', '7');
    g.style.transform = 'translate(300px, 300px)';
    g.append(c, tx); dots.append(g);
    return { l, g, c, tx };
  });

  function render() {
    const range = +input.value;
    const on = new Set(filters.filter(f => f.getAttribute('aria-pressed') === 'true').map(f => f.dataset.type));
    out.textContent = range + ' km';
    input.setAttribute('aria-valuetext', range + ' kilómetros');
    ring.setAttribute('r', String(R));
    const shown = [];
    const zonas = new Set(), puestos = [];
    for (const e of [...els].sort((p, q) => q.l.km - p.l.km)) {
      const inside = e.l.km <= range && on.has(e.l.t);
      e.g.classList.toggle('is-out', !inside);
      if (!inside) continue;
      const [x, y] = pos(e.l.km, e.l.a, range);
      // el punto se desliza a su sitio (transform con transición en app.css)
      e.g.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      // la etiqueta va del lado que tiene espacio, para que no se corte en el borde del mapa
      const izq = x > 380;
      e.tx.setAttribute('text-anchor', izq ? 'end' : 'start');
      e.tx.setAttribute('x', izq ? '-16' : '16');
      // una etiqueta por zona y solo si no pisa otra ya escrita
      const libre = !zonas.has(e.l.z) && puestos.every(([px, py]) => Math.abs(px - x) > 190 || Math.abs(py - y) > 34);
      e.tx.style.display = libre ? '' : 'none';
      if (libre) puestos.push([x, y]);
      zonas.add(e.l.z);
      shown.push(e.l);
    }
    shown.sort((p, q) => p.km - q.km);
    count.innerHTML = `<b>${shown.length} lugares</b> a ${range} km o menos`;
    // solo las filas que caben enteras en el panel; el resto se cuenta en una línea
    const item = l => `<li><i class="k-${l.t}"></i><span><b>${l.n}</b><small>${tipo[l.t]} · ${l.z}</small></span><span>${l.km} km</span></li>`;
    const visible = getComputedStyle(list).display !== 'none';
    let n = shown.length;
    const fill = k => { list.innerHTML = shown.slice(0, k).map(item).join('') + (k < shown.length ? `<li class="rd-more">y ${shown.length - k} más en el mapa</li>` : ''); };
    fill(n);
    while (visible && n > 0 && list.scrollHeight > list.clientHeight + 1) fill(--n);
  }

  input.addEventListener('input', render);
  addEventListener('resize', render);
  filters.forEach(f => f.addEventListener('click', () => {
    f.setAttribute('aria-pressed', f.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
    render();
  }));
  render();
  if (document.fonts) document.fonts.ready.then(render);
})();

// Al crear la cuenta desde la web, la sesión ya queda abierta: pasa directo al panel.
(() => {
  const form = document.querySelector('[data-registro]');
  const estado = form?.querySelector('[data-form-status]');
  if (!estado) return;
  new MutationObserver(() => { if (estado.textContent === form.dataset.sent) setTimeout(() => location.assign('app.html#perfil'), 900); })
    .observe(estado, { childList: true, characterData: true, subtree: true });
})();
