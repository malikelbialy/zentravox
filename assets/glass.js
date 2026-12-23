// The pane is a dusty window. The visitor pulls a squeegee over it: straight, clean bands with a thin water line on each side.
(() => {
  const pane = document.getElementById('pane'), dust = document.getElementById('dust'), ctx = dust.getContext('2d');
  const hint = document.getElementById('hint'), payoff = document.getElementById('payoff');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const WORD = 'امسحني', CLEAN_AT = .56, COLS = 22, ROWS = 16;
  const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  let W = 0, H = 0, K = 1, blade = 0, grid = null, dusty = 0, wiped = 0, last = null, turn = null, started = false;

  function wipe(x0, y0, x1, y1, count = true) {
    const d = Math.hypot(x1 - x0, y1 - y0); if (d < 1) return;
    const go = Math.atan2(y1 - y0, x1 - x0); // the blade follows the hand, a little behind it
    if (turn === null) turn = go; else { let diff = Math.atan2(Math.sin(go - turn), Math.cos(go - turn)); if (Math.abs(diff) > Math.PI / 2) { turn += Math.PI; diff = Math.atan2(Math.sin(go - turn), Math.cos(go - turn)); } turn += diff * clamp(d / 60, .08, 1); }
    const nx = -Math.sin(turn) * blade / 2, ny = Math.cos(turn) * blade / 2;
    ctx.globalCompositeOperation = 'destination-out'; ctx.lineCap = 'butt'; ctx.fillStyle = 'rgba(0,0,0,.97)';
    ctx.beginPath(); const back = 3 / d, bx = x0 - (x1 - x0) * back, by = y0 - (y1 - y0) * back;
    ctx.moveTo(bx + nx, by + ny); ctx.lineTo(x1 + nx, y1 + ny); ctx.lineTo(x1 - nx, y1 - ny); ctx.lineTo(bx - nx, by - ny); ctx.closePath(); ctx.fill();
    ctx.globalCompositeOperation = 'source-over'; ctx.lineWidth = 1.6;
    for (const s of [1, -1]) { ctx.strokeStyle = `rgba(255,255,255,${rand(.35, .7)})`; ctx.beginPath(); ctx.moveTo(x0 + nx * s, y0 + ny * s); ctx.lineTo(x1 + nx * s, y1 + ny * s); ctx.stroke(); }
    if (count) for (let i = 0, n = Math.ceil(d / 14); i <= n; i++) mark(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n);
  }
  function mark(x, y) {
    const r = blade * .44, cw = W / COLS, ch = H / ROWS;
    for (let c = Math.floor((x - r) / cw); c <= (x + r) / cw; c++) for (let q = Math.floor((y - r) / ch); q <= (y + r) / ch; q++) {
      const k = q * COLS + c; if (c >= 0 && c < COLS && q >= 0 && q < ROWS && grid[k] === 1) { grid[k] = 2; wiped++; }
    }
    if (wiped / dusty > CLEAN_AT) finish();
  }
  function grain() {
    const c = document.createElement('canvas'), s = 240; c.width = c.height = s;
    const g = c.getContext('2d'), img = g.createImageData(s, s), p = img.data;
    for (let i = 0; i < p.length; i += 4) { const light = Math.random() > .5; p[i] = light ? 236 : 70; p[i + 1] = light ? 228 : 62; p[i + 2] = light ? 214 : 54; p[i + 3] = Math.random() ** 3 * 80; }
    g.putImageData(img, 0, 0); return c;
  }
  function settle() {
    ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, W, H);
    const base = ctx.createLinearGradient(0, 0, W * .2, H); base.addColorStop(0, '#A79C8D'); base.addColorStop(.55, '#94897B'); base.addColorStop(1, '#7B7166');
    ctx.globalAlpha = .84; ctx.fillStyle = base; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
    const big = Math.max(W, H);
    for (let i = 0; i < 42; i++) {
      const x = rand(0, W), y = rand(0, H), r = rand(.07, .3) * big, thin = i % 3 === 0, g = ctx.createRadialGradient(x, y, 0, x, y, r), tone = thin ? '0,0,0' : i % 2 ? '222,212,196' : '58,50,42';
      ctx.globalCompositeOperation = thin ? 'destination-out' : 'source-atop'; g.addColorStop(0, `rgba(${tone},${rand(.06, .2)})`); g.addColorStop(1, `rgba(${tone},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    for (let i = 0; i < W / 26; i++) { // old rain
      const x = rand(0, W), y = rand(-.1, .8) * H, l = rand(.08, .5) * H, g = ctx.createLinearGradient(0, y, 0, y + l), dark = i % 2;
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.85, dark ? `rgba(58,48,38,${rand(.08, .24)})` : `rgba(0,0,0,${rand(.05, .2)})`); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalCompositeOperation = dark ? 'source-atop' : 'destination-out'; ctx.fillStyle = g; ctx.fillRect(x, y, rand(1.2, 5), l);
    }
    ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = ctx.createPattern(grain(), 'repeat'); ctx.fillRect(0, 0, W, H);
  }
  /* finger writing: never quite level, with the dust it pushed lying along both sides */
  const hand = (g, size) => { g.font = `200 ${size}px "Playpen Sans Arabic", "Almarai", sans-serif`; g.textAlign = 'center'; g.direction = 'rtl'; g.lineJoin = g.lineCap = 'round'; };
  function trace(size, paint) {
    const c = document.createElement('canvas'), out = document.createElement('canvas'); c.width = out.width = Math.ceil(W * K); c.height = out.height = Math.ceil(size * 2 * K);
    const g = c.getContext('2d'), o = out.getContext('2d'); g.scale(K, K); g.translate(W / 2, size); hand(g, size);
    const m = g.measureText(WORD); g.translate(0, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); paint(g);
    for (let x = 0; x < c.width; x += 2) { const t = x / K / size; o.drawImage(c, x, 0, 2, c.height, x, K * size * (Math.sin(t * 3.2) * .026 + Math.sin(t * 7.5 + 2) * .011), 2, c.height); }
    return out;
  }
  function write() {
    ctx.save(); hand(ctx, 100); const wide = ctx.measureText(WORD).width / 100, room = pane.dataset.room.split(' ').map(Number);
    const size = Math.min(W * room[2] / wide, H * .5), finger = size * .06;
    ctx.translate(W * room[0], H * room[1]); ctx.rotate(-.05);
    const put = layer => ctx.drawImage(layer, -W / 2, -size, W, size * 2);
    put(trace(size, g => {
      for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(46,38,30,.07)'; g.lineWidth = finger * (1.2 + i * .36); g.strokeText(WORD, size * .009, size * .016); }
      g.strokeStyle = 'rgba(240,232,218,.22)'; g.lineWidth = finger * 1.45; g.strokeText(WORD, -size * .005, -size * .007);
    }));
    ctx.globalCompositeOperation = 'destination-out';
    put(trace(size, g => { for (let i = 0; i < 12; i++) { g.globalAlpha = .27; g.lineWidth = finger * rand(.7, 1.15); const x = rand(-1, 1) * size * .006, y = rand(-1, 1) * size * .006; g.strokeText(WORD, x, y); g.fillText(WORD, x, y); } }));
    ctx.restore(); ctx.globalCompositeOperation = 'source-over';
  }

  function lay() {
    W = pane.clientWidth; H = pane.clientHeight; K = Math.min(devicePixelRatio || 1, 1.75);
    dust.width = W * K; dust.height = H * K; ctx.setTransform(K, 0, 0, K, 0, 0);
    blade = clamp(Math.min(W, H) * .24, 92, 210); grid = new Uint8Array(COLS * ROWS); wiped = 0; last = turn = null;
    pane.dataset.room = W / H > 1 ? '.36 .42 .52' : '.5 .44 .78';
    // only the part that shows counts: the pane's far edge is cut on the slant of the card
    const wide = W / H > 1;
    for (let q = 0; q < ROWS; q++) for (let c = 0; c < COLS; c++) { const x = (c + .5) / COLS, y = (q + .5) / ROWS; grid[q * COLS + c] = (wide ? x < 1 - .27 * y : y < 1 - .2 * x) ? 1 : 0; }
    dusty = grid.reduce((s, v) => s + (v === 1), 0);
    settle(); write(); pane.classList.remove('clean'); payoff.textContent = ''; hint.textContent = 'امسح الزجاج';
  }
  function finish() { if (pane.classList.contains('clean')) return; pane.classList.add('clean'); payoff.textContent = 'شف الفرق.'; hint.textContent = 'رجّع الغبار'; }
  function show(path, ms, then) {
    const t0 = performance.now(); let p = path(0); turn = null;
    (function step(now) {
      const t = clamp((now - t0) / ms, 0, 1), q = path(t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);
      if (started && !then) return;
      wipe(p[0], p[1], q[0], q[1], !!then); p = q;
      if (t < 1 && !pane.classList.contains('clean')) requestAnimationFrame(step); else { turn = null; if (then) then(); }
    })(t0);
  }

  const at = e => { const r = dust.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  dust.addEventListener('pointerdown', e => { last = at(e); turn = null; });
  dust.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' && !last) return;
    const p = at(e); if (last) { started = true; wipe(...last, ...p); } last = p;
  });
  ['pointerleave', 'pointerup', 'pointercancel'].forEach(n => dust.addEventListener(n, e => { if (n === 'pointerleave' || e.pointerType !== 'mouse') { last = null; turn = null; } }));
  hint.addEventListener('click', () => {
    if (pane.classList.contains('clean')) { started = false; lay(); return; }
    started = true; if (calm) { finish(); return; }
    const rows = Math.ceil(H / (blade * .86)); let i = 0;
    (function row() { const y = (i + .5) * H / rows, back = i % 2; if (i++ >= rows || pane.classList.contains('clean')) { finish(); return; } show(t => [back ? -40 + (W + 80) * t : W + 40 - (W + 80) * t, y], 240, row); })();
  });

  let seen = 0, timer = 0;
  addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(() => { if (innerWidth !== seen && !pane.classList.contains('clean')) { seen = innerWidth; lay(); } }, 180); });
  const font = document.fonts ? Promise.race([document.fonts.load('200 80px "Playpen Sans Arabic"', WORD), new Promise(r => setTimeout(r, 2500))]) : Promise.resolve();
  font.catch(() => {}).then(() => {
    seen = innerWidth; lay(); pane.classList.add('ready');
    if (!calm) setTimeout(() => { if (!started && scrollY < H * .4) show(t => [W * (-.08 + .9 * t), H * (W / H > 1 ? 1.2 - .62 * t : .98 - .3 * t)], 900); }, 1300); // one pull at the angle of their card
  });
})();
