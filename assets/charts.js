/* Small dependency-free SVG chart library. Each chart redraws to its container
   width so text stays legible on phones, and supports pointer and arrow keys. */
(function (root) {
  const C = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)'];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function parseCSV(t) {
    const rows = []; let r = [], f = '', q = false;
    for (let i = 0; i < t.length; i++) { const c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true; else if (c === ',') { r.push(f); f = ''; }
      else if (c === '\n') { r.push(f); rows.push(r); r = []; f = ''; } else if (c !== '\r') f += c; }
    if (f || r.length) { r.push(f); rows.push(r); }
    const h = rows.shift();
    return rows.filter(x => x.length === h.length).map(x => Object.fromEntries(h.map((k, i) => [k, x[i] === '' || x[i] === 'NA' ? null : (isNaN(x[i]) ? x[i] : +x[i])])));
  }
  async function load(url) { const r = await fetch(url); if (!r.ok) throw Error(url + ': HTTP ' + r.status); return parseCSV(await r.text()); }
  function ticks(a, b, n) { const s = (b - a) / n, m = 10 ** Math.floor(Math.log10(s)), k = [1, 2, 2.5, 5, 10].find(k => k * m >= s) * m; const o = []; for (let v = Math.ceil(a / k - 1e-9) * k; v <= b + k * 1e-9; v += k) o.push(+v.toPrecision(12)); return o; }
  function logTicks(a, b) { const o = []; for (let e = Math.floor(Math.log10(a)); e <= Math.log10(b); e++) for (const k of [1, 2, 5]) { const v = k * 10 ** e; if (v >= a * .999 && v <= b * 1.001) o.push(v); } return o; }
  const num = v => v == null ? 'n/a' : Math.abs(v) >= 1000 ? Math.round(v).toLocaleString('en-US') : String(+v.toFixed(Math.abs(v) < 10 ? 2 : 1));
  function mount(el, draw) { let w = 0; el.classList.add('chartbox'); const go = () => { const n = Math.max(280, el.clientWidth); if (n !== w) { w = n; draw(n); } }; if (el._ro) el._ro.disconnect(); el._ro = new ResizeObserver(go); w = 0; go(); el._ro.observe(el); }
  function tipFor(el) { let t = el.querySelector('.tip'); if (!t) { t = document.createElement('div'); t.className = 'tip'; el.appendChild(t); } return { show(x, y, h) { t.innerHTML = h; t.style.display = 'block'; const w = t.offsetWidth; t.style.left = Math.max(0, Math.min(el.clientWidth - w, x + 14 + w > el.clientWidth ? x - w - 14 : x + 14)) + 'px'; t.style.top = Math.max(0, y - 20) + 'px'; }, hide() { t.style.display = 'none'; } }; }
  const legend = s => s.length < 2 ? '' : '<ul class="legend">' + s.map((x, i) => '<li><i style="border-color:' + (x.color || C[i]) + ';border-top-style:' + (x.dash ? 'dashed' : 'solid') + '"></i>' + esc(x.name) + '</li>').join('') + '</ul>';

  /* line({series:[{name,points:[[x,y]],dash,color}], label, ylab, log, breaks:[{x,text}], fmt, xd, yd}) */
  function line(el, o) {
    const S = o.series.map((s, i) => ({ ...s, color: s.color || C[i], points: s.points.filter(p => p[1] != null) })), fmt = o.fmt || num;
    mount(el, W => {
      const H = o.height || Math.max(270, Math.min(400, W * .48)), all = S.flatMap(s => s.points);
      if (!all.length) { el.innerHTML = '<p>No observations in this range.</p>'; return; }
      let [x0, x1] = o.xd || [Math.min(...all.map(p => p[0])), Math.max(...all.map(p => p[0]))]; if (x0 === x1) x1++;
      let ys = all.map(p => p[1]), [y0, y1] = o.yd || (o.log ? [Math.min(...ys) * .85, Math.max(...ys) * 1.15] : [Math.min(0, ...ys), Math.max(...ys) * 1.06 || 1]);
      const L = 56, R = 16, T = 26, B = 34, X = x => L + (x - x0) / (x1 - x0) * (W - L - R), Y = o.log ? (y => H - B - Math.log(y / y0) / Math.log(y1 / y0) * (H - T - B)) : (y => H - B - (y - y0) / (y1 - y0) * (H - T - B));
      const yt = o.log ? logTicks(y0, y1) : ticks(y0, y1, 5), xt = ticks(x0, x1, W < 480 ? 4 : 8).filter(v => o.fractional || Number.isInteger(v));
      let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" tabindex="0" aria-label="' + esc(o.label) + '">';
      s += yt.map(v => '<path d="M' + L + ' ' + Y(v) + 'H' + (W - R) + '" stroke="var(--line)" stroke-width="' + (v === 0 ? 1.5 : .7) + '"/><text x="' + (L - 8) + '" y="' + (Y(v) + 4) + '" text-anchor="end" font-size="12">' + fmt(v) + '</text>').join('');
      s += xt.map(v => '<text x="' + X(v) + '" y="' + (H - 12) + '" text-anchor="middle" font-size="12">' + v + '</text>').join('') + '<text x="0" y="13" font-size="12">' + esc(o.ylab || '') + '</text>';
      (o.breaks || []).filter(b => b.x >= x0 && b.x <= x1).forEach((b, i) => { const r = b.side ? b.side === 'left' : X(b.x) > W * .7; s += '<path d="M' + X(b.x) + ' ' + T + 'V' + (H - B) + '" stroke="var(--muted)" stroke-dasharray="2 4"/><text x="' + (X(b.x) + (r ? -5 : 5)) + '" y="' + (T + 11 + (i % 3) * 14) + '" font-size="11" text-anchor="' + (r ? 'end' : 'start') + '" style="fill:var(--muted)">' + esc(W < 480 && /^\d{4}/.test(b.text) ? b.text.slice(0, 4) : b.text) + '</text>'; });
      S.forEach(q => { const p = q.points.filter(p => p[0] >= x0 && p[0] <= x1); if (q.band) s += '<path d="M' + q.band.map(b => X(b[0]) + ' ' + Y(b[2])).join('L') + 'L' + [...q.band].reverse().map(b => X(b[0]) + ' ' + Y(b[1])).join('L') + 'Z" fill="' + q.color + '" opacity=".15"/>';
        if (!q.dots) { let d = '', prev = null; p.forEach(a => { d += (prev === null || (q.gap && a[0] - prev > q.gap) || (q.cuts || []).some(c => prev < c && a[0] >= c) ? 'M' : 'L') + X(a[0]).toFixed(1) + ' ' + Y(a[1]).toFixed(1); prev = a[0]; }); s += '<path d="' + d + '" fill="none" stroke="' + q.color + '" stroke-width="2.2" stroke-linejoin="round"' + (q.dash ? ' stroke-dasharray="6 4"' : '') + '/>'; }
        const far = i => (i === 0 || p[i][0] - p[i - 1][0] > 2) && (i === p.length - 1 || p[i + 1][0] - p[i][0] > 2); s += p.filter((a, i) => q.dots || p.length < 45 || far(i)).map(a => '<circle cx="' + X(a[0]).toFixed(1) + '" cy="' + Y(a[1]).toFixed(1) + '" r="' + (q.dots ? 4 : 2.8) + '" fill="' + q.color + '"/>').join(''); });
      s += '<path class="ch" d="" stroke="var(--ink)" stroke-width="1"/></svg>';
      el.innerHTML = legend(S) + s; const svg = el.querySelector('svg'), ch = svg.querySelector('.ch'), tip = tipFor(el);
      const xs = [...new Set(S.flatMap(q => q.points.map(p => p[0])))].filter(v => v >= x0 && v <= x1).sort((a, b) => a - b); let cur = xs.length - 1;
      const at = i => { cur = Math.max(0, Math.min(xs.length - 1, i)); const v = xs[cur], k = svg.clientWidth / W; ch.setAttribute('d', 'M' + X(v) + ' ' + T + 'V' + (H - B)); tip.show(X(v) * k, svg.offsetTop + T + 30, '<b>' + (o.xname || '') + v + '</b>' + S.map(q => { const p = q.points.find(p => p[0] === v); return p ? '<br>' + esc(q.name) + ': ' + fmt(p[1]) : ''; }).join('')); };
      const off = () => { tip.hide(); ch.setAttribute('d', ''); };
      svg.onpointermove = e => { const b = svg.getBoundingClientRect(), v = x0 + ((e.clientX - b.left) / b.width * W - L) / (W - L - R) * (x1 - x0); let j = 0; xs.forEach((x, i) => { if (Math.abs(x - v) < Math.abs(xs[j] - v)) j = i; }); at(j); };
      svg.onpointerleave = off; svg.onblur = off; svg.onfocus = () => { if (svg.matches(':focus-visible')) at(cur); };
      svg.onkeydown = e => { const m = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (m) { e.preventDefault(); at(cur + m); } else if (e.key === 'Escape') off(); };
    });
  }
  /* scatter({points:[{x,y,name,group}], groups:[..], curve:[[x,y]], xlab, ylab, label, xfmt, logx}) */
  function scatter(el, o) {
    mount(el, W => {
      const H = Math.max(310, Math.min(460, W * .55)), P = o.points, L = 50, R = 16, T = 28, B = 48, tx = o.logx ? Math.log : (v => v);
      const xs = P.map(p => tx(p.x)), ys = P.map(p => p.y).concat((o.curve || []).map(p => p[1])), pad = (Math.max(...xs) - Math.min(...xs)) * .03, x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, y0 = o.yzero === false ? Math.min(...ys) - 1 : Math.min(0, ...ys), y1 = Math.max(...ys) * 1.05;
      const X = v => L + (tx(v) - x0) / (x1 - x0) * (W - L - R), Y = v => H - B - (v - y0) / (y1 - y0) * (H - T - B), xf = o.xfmt || num;
      const xt = o.logx ? logTicks(Math.exp(x0), Math.exp(x1)).filter(v => W > 520 || /^[15]/.test(String(v))) : ticks(x0, x1, W < 480 ? 4 : 7);
      let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" tabindex="0" aria-label="' + esc(o.label) + '">';
      s += ticks(y0, y1, 5).map(v => '<path d="M' + L + ' ' + Y(v) + 'H' + (W - R) + '" stroke="var(--line)" stroke-width=".7"/><text x="' + (L - 7) + '" y="' + (Y(v) + 4) + '" text-anchor="end" font-size="12">' + num(v) + '</text>').join('') + xt.map(v => '<text x="' + X(v) + '" y="' + (H - 28) + '" text-anchor="middle" font-size="12">' + xf(v) + '</text>').join('') + '<text x="0" y="13" font-size="12">' + esc(o.ylab) + '</text><text x="' + (W - R) + '" y="' + (H - 8) + '" text-anchor="end" font-size="12">' + esc(o.xlab) + '</text>';
      s += P.map((p, i) => '<circle data-i="' + i + '" cx="' + X(p.x).toFixed(1) + '" cy="' + Y(p.y).toFixed(1) + '" r="' + (p.r || 5) + '" fill="' + C[p.group || 0] + '" fill-opacity="' + (p.group ? 1 : (o.opacity || .55)) + '" stroke="var(--card)" stroke-width="1"/>').join('');
      if (o.curve) s += '<path d="M' + o.curve.map(p => X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('L') + '" fill="none" stroke="var(--ink)" stroke-width="2"/>';
      if (o.curve2) s += '<path d="M' + o.curve2.map(p => X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('L') + '" fill="none" stroke="var(--ink)" stroke-width="2" stroke-dasharray="6 4"/>';
      s += P.filter(p => p.tag && (W >= 480 || p.name === 'India')).map(p => { const e = X(p.x) > W - 90; return '<text x="' + (X(p.x) + (e ? -8 : 8)) + '" y="' + (Y(p.y) + 4 + (p.dy || 0)) + '" text-anchor="' + (e ? 'end' : 'start') + '" font-size="12" font-weight="600">' + esc(p.name) + '</text>'; }).join('') + '<circle class="ring" r="8" visibility="hidden" fill="none" stroke="var(--ink)" stroke-width="2"/></svg>';
      el.innerHTML = (o.groups ? '<ul class="legend">' + o.groups.map((g, i) => '<li><i class="dot" style="background:' + C[i] + '"></i>' + esc(g) + '</li>').join('') + '</ul>' : '') + s;
      const svg = el.querySelector('svg'), tip = tipFor(el), ring = svg.querySelector('.ring'), order = P.map((p, i) => i).sort((a, b) => P[a].x - P[b].x); let cur = 0;
      const at = i => { const p = P[i], k = svg.clientWidth / W; ring.setAttribute('visibility', 'visible'); ring.setAttribute('cx', X(p.x)); ring.setAttribute('cy', Y(p.y)); tip.show(X(p.x) * k, svg.offsetTop + Y(p.y) * k, '<b>' + esc(p.name || '') + '</b><br>' + esc(o.xlab) + ': ' + xf(p.x) + '<br>' + esc(o.ylab) + ': ' + num(p.y)); };
      const off = () => { tip.hide(); ring.setAttribute('visibility', 'hidden'); };
      svg.onpointermove = e => { const b = svg.getBoundingClientRect(), mx = (e.clientX - b.left) / b.width * W, my = (e.clientY - b.top) / b.height * H; let j = -1, d = 26 * 26; P.forEach((p, i) => { const q = (X(p.x) - mx) ** 2 + (Y(p.y) - my) ** 2; if (q < d) { d = q; j = i; } }); if (j >= 0) at(j); else off(); };
      svg.onpointerleave = off; svg.onblur = off; svg.onkeydown = e => { const m = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (m) { e.preventDefault(); cur = (cur + m + P.length) % P.length; at(order[cur]); } else if (e.key === 'Escape') off(); };
    });
  }
  /* bars for a histogram: ({bins:[{x0,x1,n}], groups}) with overlaid outlines */
  function hist(el, o) {
    mount(el, W => {
      const H = Math.max(260, W * .4), L = 46, R = 14, T = 26, B = 40, [x0, x1] = o.xd, mx = Math.max(...o.series.flatMap(s => s.counts)) * 1.08, n = o.series[0].counts.length, X = v => L + (v - x0) / (x1 - x0) * (W - L - R), Y = v => H - B - v / mx * (H - T - B);
      let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.label) + '">' + ticks(0, mx, 4).map(v => '<path d="M' + L + ' ' + Y(v) + 'H' + (W - R) + '" stroke="var(--line)" stroke-width=".7"/><text x="' + (L - 7) + '" y="' + (Y(v) + 4) + '" text-anchor="end" font-size="12">' + v + '</text>').join('') + ticks(x0, x1, 6).map(v => '<text x="' + X(v) + '" y="' + (H - 20) + '" text-anchor="middle" font-size="12">' + v + '</text>').join('') + '<text x="0" y="13" font-size="12">' + esc(o.ylab) + '</text><text x="' + (W - R) + '" y="' + (H - 3) + '" text-anchor="end" font-size="12">' + esc(o.xlab) + '</text>';
      o.series.forEach((q, i) => { let d = 'M' + X(x0) + ' ' + Y(0); q.counts.forEach((c, j) => { const a = x0 + (x1 - x0) * j / n, b = x0 + (x1 - x0) * (j + 1) / n; d += 'L' + X(a) + ' ' + Y(c) + 'L' + X(b) + ' ' + Y(c); }); s += '<path d="' + d + 'L' + X(x1) + ' ' + Y(0) + '" fill="' + C[i] + '" fill-opacity=".14" stroke="' + C[i] + '" stroke-width="2"' + (i ? ' stroke-dasharray="6 3"' : '') + '/>'; });
      if (o.truth != null) s += '<path d="M' + X(o.truth) + ' ' + T + 'V' + (H - B) + '" stroke="var(--ink)" stroke-width="2"/><text x="' + (X(o.truth) + 6) + '" y="' + (T + 10) + '" font-size="12">truth = ' + o.truth + '</text>';
      el.innerHTML = legend(o.series.map((q, i) => ({ name: q.name, dash: i }))) + s + '</svg>';
    });
  }
  /* dumbbell({rows:[{name,a,b}], an, bn, unit, logx}) */
  function dumbbell(el, o) {
    mount(el, W => {
      const rh = 23, L = W < 480 ? 112 : 170, R = 44, T = 26, H = T + o.rows.length * rh + 28, mx = Math.max(...o.rows.map(r => Math.max(r.a, r.b))), mn = Math.min(...o.rows.map(r => Math.min(r.a, r.b))) * .85, X = v => L + Math.log(v / mn) / Math.log(mx / mn) * (W - L - R);
      let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.label) + '">' + logTicks(mn, mx).map(v => '<path d="M' + X(v) + ' ' + (T - 6) + 'V' + (H - 24) + '" stroke="var(--line)" stroke-width=".7"/><text x="' + X(v) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="12">' + v + '</text>').join('');
      o.rows.forEach((r, i) => { const y = T + i * rh + 8; s += '<g><title>' + esc(r.name + ': ' + o.an + ' ' + r.a + ', ' + o.bn + ' ' + r.b) + '</title><text x="' + (L - 10) + '" y="' + (y + 4) + '" text-anchor="end" font-size="' + (W < 480 ? 11 : 13) + '">' + esc(r.name) + '</text><path d="M' + X(r.a) + ' ' + y + 'H' + X(r.b) + '" stroke="var(--line)" stroke-width="3"/><circle cx="' + X(r.b) + '" cy="' + y + '" r="5" fill="' + C[1] + '"/><circle cx="' + X(r.a) + '" cy="' + y + '" r="5" fill="' + C[0] + '"/><text x="' + (X(r.a) + (r.a >= r.b ? 9 : -9)) + '" y="' + (y + 4) + '" text-anchor="' + (r.a >= r.b ? 'start' : 'end') + '" font-size="11">' + r.a + '</text></g>'; });
      el.innerHTML = '<ul class="legend"><li><i class="dot" style="background:' + C[0] + '"></i>' + esc(o.an) + '</li><li><i class="dot" style="background:' + C[1] + '"></i>' + esc(o.bn) + '</li></ul>' + s + '</svg>';
    });
  }
  function table(el, cols, rows, cap) { el.innerHTML = '<div class="scroll" tabindex="0" role="region" aria-label="' + esc(cap) + '"><table><caption>' + esc(cap) + '</caption><thead><tr>' + cols.map((c, i) => '<th scope="col"' + (i ? ' class="n"' : '') + '>' + esc(c) + '</th>').join('') + '</tr></thead><tbody>' + rows.map(r => '<tr>' + r.map((v, i) => '<td' + (i ? ' class="n"' : '') + '>' + (v == null ? '<span class="muted">n/a</span>' : esc(v)) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>'; }
  function save(name, head, rows) { const u = URL.createObjectURL(new Blob([[head, ...rows].map(r => r.map(v => v == null ? '' : /[",]/.test(v) ? '"' + String(v).replace(/"/g, '""') + '"' : v).join(',')).join('\n') + '\n'], { type: 'text/csv' })), a = document.createElement('a'); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); }
  function fail(e) { console.error(e); const m = document.querySelector('main'); const p = document.createElement('p'); p.className = 'note'; p.setAttribute('role', 'alert'); p.textContent = 'The data files could not be loaded, so the charts are empty. The CSV files are linked on this page. (' + e.message + ')'; m.insertBefore(p, m.children[1] || null); }
  root.Charts = { line, scatter, hist, dumbbell, table, load, save, num, esc, parseCSV, fail };
})(typeof window === 'undefined' ? globalThis : window);
