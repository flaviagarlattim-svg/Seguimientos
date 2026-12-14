// Tablero de seguimiento A&B · Viajero Hostels. Dibuja cifras, tablas y gráficos con los datos de datos.js para la sede elegida.
(function () {
  'use strict';
  const COLORS = ['#E8743B', '#19A979', '#E3B505', '#5899DA', '#945ECF', '#13A4B4'];
  const loc = d3.formatLocale({ decimal: ',', thousands: '.', grouping: [3], currency: ['$', ''] });
  const f0 = loc.format(',.0f'), f1 = loc.format(',.1f'), f2 = loc.format(',.2f');
  function fmt(v, t) {
    if (t === 'txt') return v == null || v === '' ? '—' : String(v);
    if (v === null || v === undefined || v === '' || isNaN(+v)) return '—';
    v = +v;
    switch (t) {
      case 'm': return Math.abs(v) >= 1e6 ? '$' + f2(v / 1e6) + ' M' : '$' + f0(v / 1e3) + ' mil';
      case 'mshort': return Math.abs(v) >= 1e6 ? '$' + f1(v / 1e6) + ' M' : '$' + f0(v / 1e3) + ' mil';
      case 'cop': return '$' + f0(v);
      case 'int': return f0(v);
      case 'dec': return f2(v);
      case 'dec1': return f1(v);
      case 'pct': return f1(v * 100) + '%';
      case 'pct0': return f0(v * 100) + '%';
      case 'var': return (v > 0 ? '+' : v < 0 ? '−' : '') + f0(Math.abs(v * 100)) + '%';
      case 'varabs': return f0(Math.abs(v * 100)) + '%';
      default: return f0(v);
    }
  }
  const ALL = window.AYB || [];
  const SEDES = ['Bogotá', 'Cali', 'Cartagena', 'Getsemaní', 'Guatapé', 'Medellín', 'Salento', 'San Andrés', 'Santa Marta', 'Tayrona'];
  let sede = decodeURIComponent((location.hash || '').replace('#sede=', '')) || 'Bogotá';
  if (!SEDES.includes(sede)) sede = 'Bogotá';
  let rows = [], byKey = {};

  function total() {
    const b = rows.filter((r) => r.grupo === 'bloque');
    if (!b.length) return {};
    const s = (m) => b.reduce((a, r) => a + Number(r[m] || 0), 0);
    const prom = (s('ago') + s('sep') + s('oct')) / 3, pa = (s('a_sep') + s('a_oct') + s('a_nov')) / 3;
    return { ago: s('ago'), sep: s('sep'), oct: s('oct'), nov: s('nov'), var_oct: s('nov') / s('oct') - 1, var_prom: s('nov') / prom - 1,
      a_ago: s('a_ago'), a_sep: s('a_sep'), a_oct: s('a_oct'), a_nov: s('a_nov'), a_dic: s('a_dic'),
      a_var: s('a_nov') ? s('a_dic') / s('a_nov') - 1 : null, a_varp: pa ? s('a_dic') / pa - 1 : null };
  }
  const AMAP = { nov: 'a_dic', oct: 'a_nov', ago: 'a_ago', var_oct: 'a_var', var_prom: 'a_varp' };

  function drawValues() {
    const tot = total();
    document.querySelectorAll('[data-v]').forEach((el) => {
      const [k, f0_, t] = el.dataset.v.split('|');
      const row = k === '@total' ? tot : byKey[k];
      const f = el.closest('.cr-grpA') && AMAP[f0_] ? AMAP[f0_] : f0_;
      const v = row ? row[f] : null;
      el.textContent = fmt(v, t);
      el.classList.toggle('cr-up', t === 'var' && v > 0.005);
      el.classList.toggle('cr-down', t === 'var' && v < -0.005);
    });
    document.querySelectorAll('[data-draw="sede-nombre"]').forEach((el) => { el.textContent = sede; });
  }

  function drawLi(el) {
    el.replaceChildren();
    rows.filter((r) => r.grupo === el.dataset.grupo).sort((a, b) => a.orden - b.orden).forEach((r) => {
      const li = document.createElement('li'), b = document.createElement('b');
      b.textContent = r.indicador; li.append(b, document.createTextNode(r.t || '')); el.appendChild(li);
    });
    const box = el.closest('.cr-concl');
    if (box) box.hidden = !el.children.length;
  }

  function drawTbl(tb) {
    tb.replaceChildren();
    const cols = tb.dataset.cols.split(','), base = tb.dataset.fmt, cfs = tb.dataset.colfmt ? tb.dataset.colfmt.split(',') : null;
    let data = rows.filter((r) => r.grupo === tb.dataset.grupo);
    if (tb.dataset.sort) data = data.slice().sort((a, b) => (+b[tb.dataset.sort] || 0) - (+a[tb.dataset.sort] || 0));
    const salen = (tb.dataset.out || '').split(',');
    let hide = -1;
    if (tb.dataset.hidecolSede) { const [i, s] = tb.dataset.hidecolSede.split(':'); if (!s.split('|').includes(sede)) hide = +i; }
    data.forEach((r) => {
      const tr = document.createElement('tr');
      if (salen.includes(r.key)) tr.className = 'cr-out';
      else if (!(+r.ago || 0) && !(+r.sep || 0) && (+r.nov || 0) > 0) tr.className = 'cr-new';
      const td0 = document.createElement('td'); td0.textContent = r.indicador; tr.appendChild(td0);
      cols.forEach((c, ci) => {
        const td = document.createElement('td'), v = r[c];
        if (ci + 1 === hide) td.hidden = true;
        const rf = (cfs && cfs[ci]) || r.fmt || base;
        const cf = c.startsWith('pd_') ? (rf === 'm' ? 'cop' : rf === 'int' ? 'dec' : rf) : rf;
        const isVar = c.startsWith('var') || c === 'a_var' || c === 'a_varp';
        if (isVar && r.var_tipo === 'pp' && v != null) td.textContent = (v > 0 ? '+' : v < 0 ? '−' : '') + fmt(Math.abs(v), 'pct').replace('%', ' pp');
        else if ((c === 'var_pd' || c === 'var_pdd' || c === 'var_dic') && v == null) td.textContent = '—';
        else td.textContent = isVar ? (v == null ? ((+(c.startsWith('a_') ? r.a_dic : r.nov) || 0) > 0 ? 'nuevo' : '—') : fmt(v, 'var')) : fmt(v, cf);
        if (isVar && v != null) td.className = v > 0.005 ? 'cr-up' : v < -0.005 ? 'cr-down' : '';
        tr.appendChild(td);
      });
      tb.appendChild(tr);
    });
    const th = tb.closest('table').querySelectorAll('thead th');
    if (tb.dataset.hidecolSede) th.forEach((h, i) => { if (i === +tb.dataset.hidecolSede.split(':')[0]) h.hidden = hide !== -1; });
  }

  function tipAt(el, tip, ev, dy) {
    const [px, py] = d3.pointer(ev, el), tw = tip.node().offsetWidth;
    tip.style('left', Math.min(Math.max(0, px + 10), el.clientWidth - tw) + 'px').style('top', Math.max(0, py - dy) + 'px');
  }

  function drawGbar(el) {
    const keys = el.dataset.keys.split(','), names = el.dataset.names.split('|'), ft = el.dataset.fmt;
    const ukeys = el.dataset.units ? el.dataset.units.split(',') : [];
    const series = keys.map((k, i) => ({ key: k, name: names[i], row: byKey[k] || {}, urow: ukeys[i] ? byKey[ukeys[i]] : null, c: COLORS[i % COLORS.length] }));
    const esA = !el.dataset.fields && el.dataset.suffix === undefined && series.some((s) => s.row.a_nov !== undefined);
    const ms = (el.dataset.fields || (esA ? 'a_ago,a_sep,a_oct,a_nov' : 'ago,sep,oct,nov')).split(',');
    const fDic = ms[0].replace(/ago$/, 'dic');
    if (series.some((s) => s.row[fDic] != null)) ms.push(fDic);
    const MN = { ago: 'Ago', sep: 'Sep', oct: 'Oct', nov: 'Nov', dic: 'Dic' };
    const mn = ms.map((f) => MN[f.replace(/^(a_|pd_)/, '')]);
    const suf = el.dataset.suffix !== undefined ? el.dataset.suffix : esA ? ' 1–13' : el.dataset.fields ? ' · promedio diario' : '';
    const uf = (u) => (u == null || isNaN(u) ? '' : loc.format(el.dataset.fields ? ',.1f' : ',.0f')(u) + ' uds');
    const W = Math.max(260, el.clientWidth || 600), H = +el.dataset.h || 240;
    el.replaceChildren();
    const svg = d3.select(el).append('svg').attr('width', '100%').attr('height', H).attr('viewBox', `0 0 ${W} ${H}`);
    const maxV = d3.max(series, (s) => d3.max(ms, (m) => +s.row[m] || 0)) || 1;
    const y0 = d3.scaleLinear().domain([0, maxV * 1.12]).nice(), ticks = y0.ticks(4);
    const tf = (v) => fmt(v, ft === 'm' ? 'mshort' : ft);
    const probe = svg.append('g'); const tw = ticks.map((v) => probe.append('text').text(tf(v)).node().getComputedTextLength()); probe.remove();
    const mL = (d3.max(tw) || 30) + 10, mR = 6, mT = ukeys.length ? 36 : 18, mB = 24;
    const x0 = d3.scaleBand().domain(ms).range([mL, W - mR]).paddingInner(0.25).paddingOuter(0.1);
    const x1 = d3.scaleBand().domain(keys).range([0, x0.bandwidth()]).padding(0.08);
    const y = y0.range([H - mB, mT]);
    const g = svg.append('g');
    g.selectAll('line').data(ticks).join('line').attr('x1', mL).attr('x2', W - mR).attr('y1', y).attr('y2', y).attr('class', 'grid');
    g.selectAll('text.yt').data(ticks).join('text').attr('x', mL - 6).attr('y', (v) => y(v) + 4).attr('text-anchor', 'end').text(tf);
    g.selectAll('text.xt').data(ms).join('text').attr('x', (m) => x0(m) + x0.bandwidth() / 2).attr('y', H - 6).attr('text-anchor', 'middle').text((m, i) => mn[i]);
    const tip = d3.select(el).append('div').attr('class', 'cr-tip').style('display', 'none');
    const bars = [];
    ms.forEach((m, mi) => series.forEach((s) => bars.push({ m, mi, s, v: +s.row[m] || 0, u: s.urow ? +s.urow[m] : null })));
    svg.append('g').selectAll('rect').data(bars).join('rect')
      .attr('x', (b) => x0(b.m) + x1(b.s.key)).attr('width', x1.bandwidth()).attr('y', (b) => y(b.v)).attr('height', (b) => Math.max(0, y(0) - y(b.v))).attr('rx', 2)
      .style('fill', (b) => b.s.c).style('opacity', (b) => (b.mi === ms.length - 1 ? 1 : 0.8))
      .on('pointerenter pointermove', (ev, b) => {
        tip.style('display', null).selectAll('*').remove();
        tip.append('div').append('b').text(mn[b.mi] + (!esA && ms[b.mi] === fDic ? ' (13 días)' : '') + suf + ' · ' + b.s.name);
        tip.append('div').text(fmt(b.v, ft));
        if (b.u !== null) tip.append('div').text(uf(b.u) + (el.dataset.fields ? ' por día' : ''));
        tipAt(el, tip, ev, 44);
      }).on('pointerleave', () => tip.style('display', 'none'));
    if (series.length <= 2 || W > 560) {
      svg.append('g').selectAll('text').data(bars).join('text').attr('class', 'vl').attr('text-anchor', 'middle').style('font-size', series.length > 2 ? '10px' : '11px')
        .each(function (b) {
          const t = d3.select(this), xx = x0(b.m) + x1(b.s.key) + x1.bandwidth() / 2, yy = y(b.v);
          if (b.u === null || isNaN(b.u)) { t.attr('x', xx).attr('y', yy - 4).text(tf(b.v)); return; }
          t.append('tspan').attr('x', xx).attr('y', yy - 17).text(tf(b.v));
          t.append('tspan').attr('x', xx).attr('y', yy - 4).attr('class', 'muted').text(uf(b.u));
        });
    }
  }

  function drawHbar(el) {
    const ft = el.dataset.fmt, O = 'a_nov', N = 'a_dic';
    const data = rows.filter((r) => r.grupo === el.dataset.grupo && ((+r[O] || 0) + (+r[N] || 0)) > 0).sort((a, b) => (+b[N] || 0) - (+a[N] || 0));
    el.replaceChildren();
    if (!data.length) { el.textContent = 'Sin datos.'; return; }
    const W = Math.max(260, el.clientWidth || 500), H = data.length * 40 + 8;
    const svg = d3.select(el).append('svg').attr('width', '100%').attr('height', H).attr('viewBox', `0 0 ${W} ${H}`);
    const uds = (u) => (u == null || isNaN(u) ? '' : ' · ' + fmt(u, 'int') + ' uds');
    const labN = (r) => fmt(r[N], 'mshort') + uds(r.a_u_dic), labO = (r) => fmt(r[O], 'mshort') + uds(r.a_u_nov);
    const probe = svg.append('g');
    const lw = d3.max(data, (r) => probe.append('text').text(r.indicador).node().getComputedTextLength()) || 60;
    const vw = d3.max(data, (r) => Math.max(probe.append('text').text(labN(r)).node().getComputedTextLength(), probe.append('text').text(labO(r)).node().getComputedTextLength())) || 40;
    probe.remove();
    const mL = Math.min(lw + 10, W * 0.4), mR = vw + 10;
    const x = d3.scaleLinear().domain([0, d3.max(data, (r) => Math.max(+r[O] || 0, +r[N] || 0)) || 1]).range([mL, W - mR]);
    const y = d3.scaleBand().domain(data.map((r) => r.key)).range([4, H - 4]).paddingInner(0.25), bh = y.bandwidth() / 2;
    const tip = d3.select(el).append('div').attr('class', 'cr-tip').style('display', 'none');
    const gr = svg.append('g').selectAll('g').data(data).join('g').attr('transform', (r) => `translate(0,${y(r.key)})`);
    gr.append('text').attr('x', mL - 8).attr('y', y.bandwidth() / 2 + 4).attr('text-anchor', 'end').text((r) => r.indicador);
    gr.append('rect').attr('x', mL).attr('height', bh - 1).attr('width', (r) => Math.max(0, x(+r[O] || 0) - mL)).attr('rx', 2).style('fill', COLORS[1]);
    gr.append('rect').attr('x', mL).attr('y', bh).attr('height', bh - 1).attr('width', (r) => Math.max(0, x(+r[N] || 0) - mL)).attr('rx', 2).style('fill', COLORS[0]);
    gr.append('text').attr('class', 'vl').attr('x', (r) => x(+r[N] || 0) + 5).attr('y', bh + bh / 2 + 3).text(labN);
    gr.append('text').attr('x', (r) => x(+r[O] || 0) + 5).attr('y', bh / 2 + 3).style('font-size', '10px').text(labO);
    gr.append('rect').attr('width', W).attr('height', y.bandwidth()).style('fill', 'transparent')
      .on('pointerenter pointermove', (ev, r) => {
        tip.style('display', null).selectAll('*').remove();
        tip.append('div').append('b').text(r.indicador);
        tip.append('div').text('Nov 1–13: ' + fmt(r[O], ft) + uds(r.a_u_nov));
        tip.append('div').text('Dic 1–13: ' + fmt(r[N], ft) + uds(r.a_u_dic) + (r.a_var != null ? ' (' + fmt(r.a_var, 'var') + ' vs nov 1–13)' : ''));
        tipAt(el, tip, ev, 60);
      }).on('pointerleave', () => tip.style('display', 'none'));
  }

  function drawNac(el) {
    const m = el.dataset.month;
    const data = rows.filter((r) => r.grupo === 'nac' && +r[m] > 0).sort((a, b) => +b[m] - +a[m]);
    el.replaceChildren();
    if (!data.length) { el.textContent = 'Sin datos para este mes.'; return; }
    const W = Math.max(260, el.clientWidth || 500), H = data.length * 36 + 4;
    const svg = d3.select(el).append('svg').attr('width', '100%').attr('height', H).attr('viewBox', `0 0 ${W} ${H}`);
    const lab = (r) => fmt(r[m], 'int') + ' · ' + fmt(r['pct_' + m], 'pct');
    const probe = svg.append('g');
    const lw = d3.max(data, (r) => probe.append('text').text(r.indicador).node().getComputedTextLength()) || 60;
    const vw = d3.max(data, (r) => probe.append('text').text(lab(r)).node().getComputedTextLength()) || 50;
    probe.remove();
    const mL = Math.min(lw + 12, W * 0.4), mR = vw + 12;
    const x = d3.scaleLinear().domain([0, d3.max(data, (r) => +r[m])]).range([mL, W - mR]);
    const y = d3.scaleBand().domain(data.map((r) => r.key)).range([2, H - 2]).paddingInner(0.25);
    const g = svg.append('g').selectAll('g').data(data).join('g').attr('transform', (r) => `translate(0,${y(r.key)})`);
    g.append('text').attr('x', mL - 8).attr('y', y.bandwidth() / 2 + 4).attr('text-anchor', 'end').text((r) => r.indicador);
    g.append('rect').attr('x', mL).attr('height', y.bandwidth()).attr('width', (r) => Math.max(0, x(+r[m]) - mL)).attr('rx', 4).style('fill', COLORS[1]);
    g.append('text').attr('class', 'vl').attr('x', (r) => x(+r[m]) + 6).attr('y', y.bandwidth() / 2 + 4).text(lab);
  }

  function drawDesdia(el) {
    const data = rows.filter((r) => r.grupo === 'des_dia' && r.uds != null);
    el.replaceChildren();
    if (!data.length) { el.textContent = 'Sin datos.'; return; }
    const metaDia = +data[0].meta || 0;
    const W = Math.max(300, el.clientWidth || 700), H = 260, mL = 34, mR = 8, mT = 18, mB = 24;
    const svg = d3.select(el).append('svg').attr('width', '100%').attr('height', H).attr('viewBox', `0 0 ${W} ${H}`);
    const x = d3.scaleBand().domain(data.map((r) => r.indicador)).range([mL, W - mR]).padding(0.25);
    const y = d3.scaleLinear().domain([0, Math.max(metaDia, d3.max(data, (r) => +r.uds || 0)) * 1.15]).nice().range([H - mB, mT]);
    const ticks = y.ticks(5);
    svg.append('g').selectAll('line').data(ticks).join('line').attr('x1', mL).attr('x2', W - mR).attr('y1', y).attr('y2', y).attr('class', 'grid');
    svg.append('g').selectAll('text').data(ticks).join('text').attr('x', mL - 6).attr('y', (v) => y(v) + 4).attr('text-anchor', 'end').text((v) => fmt(v, 'int'));
    const step = W < 420 ? 2 : 1;
    svg.append('g').selectAll('text').data(data.filter((r, i) => i % step === 0)).join('text').attr('x', (r) => x(r.indicador) + x.bandwidth() / 2).attr('y', H - 6).attr('text-anchor', 'middle').text((r) => r.indicador);
    const tip = d3.select(el).append('div').attr('class', 'cr-tip').style('display', 'none');
    svg.append('g').selectAll('rect').data(data).join('rect')
      .attr('x', (r) => x(r.indicador)).attr('width', x.bandwidth()).attr('y', (r) => y(+r.uds)).attr('height', (r) => y(0) - y(+r.uds)).attr('rx', 2)
      .attr('class', (r) => (+r.cumple ? 'ok' : 'bad'))
      .on('pointerenter pointermove', (ev, r) => {
        tip.style('display', null).selectAll('*').remove();
        tip.append('div').append('b').text('Día ' + r.indicador + ' de noviembre');
        tip.append('div').text(fmt(r.uds, 'int') + ' desayunos · meta ' + fmt(r.meta, 'int'));
        tip.append('div').text(+r.cumple ? 'Cumplió la meta del día' : 'No cumplió la meta del día');
        tipAt(el, tip, ev, 60);
      }).on('pointerleave', () => tip.style('display', 'none'));
    if (W >= 380) svg.append('g').selectAll('text').data(data).join('text').attr('class', 'vl').attr('x', (r) => x(r.indicador) + x.bandwidth() / 2).attr('y', (r) => y(+r.uds) - 4).attr('text-anchor', 'middle').style('font-size', '10px').text((r) => fmt(r.uds, 'int'));
    svg.append('line').attr('x1', mL).attr('x2', W - mR).attr('y1', y(metaDia)).attr('y2', y(metaDia)).attr('class', 'ref');
    svg.append('text').attr('x', W - mR).attr('y', y(metaDia) - 5).attr('text-anchor', 'end').attr('class', 'reflab').text('Meta del día (' + fmt(metaDia, 'int') + ')');
  }

  function render() {
    rows = ALL.filter((r) => (r.sede || 'Cali') === sede);
    byKey = {}; rows.forEach((r) => { byKey[r.key] = r; });
    document.getElementById('sel-sede').value = sede;
    document.querySelectorAll('[data-sede]').forEach((el) => { el.hidden = !el.dataset.sede.split('|').includes(sede); });
    document.querySelectorAll('[data-sede-excluir]').forEach((el) => { el.hidden = el.dataset.sedeExcluir.split('|').includes(sede); });
    drawValues();
    document.querySelectorAll('[data-draw="li"]').forEach(drawLi);
    document.querySelectorAll('[data-draw="tbl"]').forEach(drawTbl);
    const charts = () => {
      document.querySelectorAll('[data-draw="gbar"]').forEach(drawGbar);
      document.querySelectorAll('[data-draw="hbar"]').forEach(drawHbar);
      document.querySelectorAll('[data-draw="nac"]').forEach(drawNac);
      document.querySelectorAll('[data-draw="desdia"]').forEach(drawDesdia);
    };
    charts();
    document.querySelectorAll('.cr-leg i[data-ci]').forEach((i) => { i.style.background = COLORS[+i.dataset.ci || 0]; });
    window.__redraw = charts;
  }

  document.getElementById('sel-sede').addEventListener('change', (e) => {
    sede = e.target.value; history.replaceState(null, '', '#sede=' + encodeURIComponent(sede)); render();
  });
  window.addEventListener('hashchange', () => {
    const h = decodeURIComponent((location.hash || '').replace('#sede=', ''));
    if (SEDES.includes(h) && h !== sede) { sede = h; render(); }
  });
  // Los gráficos dentro de bloques A cerrados se dibujan al abrirlos (necesitan ancho)
  document.querySelectorAll('details').forEach((d) => d.addEventListener('toggle', () => { if (d.open && window.__redraw) window.__redraw(); }));
  let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => window.__redraw && window.__redraw(), 200); });
  window.addEventListener('beforeprint', () => document.querySelectorAll('details.cr-grpA').forEach((d) => { d.open = true; }));
  render();
})();
