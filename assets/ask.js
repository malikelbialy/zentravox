const $ = id => document.getElementById(id), all = (s, r = document) => [...r.querySelectorAll(s)];
const ask = { kind: 'home', place: '', jobs: new Set(['تنظيف عميق']), area: 300, day: 0, time: 0, hood: '' };

/* ---------- time, always Riyadh ---------- */
const riyadh = (plus = 0) => new Date(Date.now() + (3 + plus * 24) * 36e5); // read with getUTC*
const dayName = i => ['اليوم', 'بكرة'][i] || 'يوم ' + riyadh(i).toLocaleDateString('ar', { weekday: 'long', timeZone: 'UTC' });
const times = d => SHOP.times.filter(t => d || t[1] >= riyadh().getUTCHours() + riyadh().getUTCMinutes() / 60 + SHOP.lead);

/* ---------- the three slanted windows ---------- */
$('strips').innerHTML = Object.entries(KINDS).map(([k, v]) => `<label class="strip"><input type="radio" name="kind" value="${k}"><img src="${PHOTO(v.photo)}" alt="${v.alt}" loading="lazy"><span>${v.name}</span></label>`).join('');
$('strips').addEventListener('change', e => { ask.kind = e.target.value; ask.place = ''; ask.jobs = new Set([...ask.jobs].filter(j => KINDS[ask.kind].jobs.includes(j))); if (!ask.jobs.size) ask.jobs.add(KINDS[ask.kind].jobs[0]); draw(); });
$('jobs').addEventListener('change', e => { ask.jobs[e.target.checked ? 'add' : 'delete'](e.target.value); draw(true); });
$('handBtn').addEventListener('click', () => {
  if (!KINDS[ask.kind].jobs.includes(FINISH)) { ask.kind = 'building'; ask.place = ''; ask.jobs = new Set(); }
  ask.jobs.add(FINISH); draw(); $('ask').scrollIntoView();
});

/* ---------- drawing ---------- */
function fill(slot, options, value, text) {
  const s = slot.querySelector('select'); s.innerHTML = options.map(([v, t]) => `<option value="${v}">${t}</option>`).join(''); s.value = value; slot.querySelector('b').textContent = text;
}
const jobWords = () => { const j = [...ask.jobs]; return j.length > 2 ? `${j[0]} و${j.length - 1} غيرها` : j.join(' و') || 'اختر الخدمة'; };
const spread = v => Math.round(50 * 100 ** (v / 100) / 10) * 10, unspread = a => Math.log(Math.min(5000, Math.max(50, a)) / 50) / Math.log(100) * 100; // 50 to 5000 on a log scale
function draw(keepJobs) {
  const k = KINDS[ask.kind], list = times(ask.day); if (!ask.place) ask.place = k.places[0]; if (!list.some(t => t[1] === ask.time)) ask.time = list[0][1];
  all('.strip').forEach(s => { const i = s.querySelector('input'); i.checked = i.value === ask.kind; s.classList.toggle('on', i.checked); });
  $('jobsNote').textContent = k.note;
  if (!keepJobs) $('jobs').innerHTML = k.jobs.map(j => `<label><input type="checkbox" value="${j}"${ask.jobs.has(j) ? ' checked' : ''}><span>${j}</span></label>`).join('');
  fill($('s-place'), Object.values(KINDS).flatMap(v => v.places).map(p => [p, p]), ask.place, ask.place);
  fill($('s-day'), [0, 1, 2, 3, 4, 5, 6].filter(i => times(i).length).map(i => [i, dayName(i)]), ask.day, dayName(ask.day));
  fill($('s-time'), list.map(([t, h]) => [h, t]), ask.time, `الساعة ${list.find(t => t[1] === ask.time)[0]}`);
  fill($('s-hood'), [['', 'اختر الحي'], ...SHOP.hoods.map(h => [h, h]), ['*', 'حي ثاني']], ask.hood, ask.hood === '*' ? 'حي' : ask.hood ? `حي ${ask.hood}` : 'أي حي؟');
  $('hoodOther').hidden = ask.hood !== '*'; $('s-hood').classList.toggle('empty', !ask.hood);
  $('picked').textContent = jobWords(); $('picked').classList.toggle('empty', !ask.jobs.size);
  $('sum').textContent = ask.jobs.size ? `${[...ask.jobs].join('، ')}.` : '';
  $('range').style.setProperty('--at', $('range').value + '%');
  const has = [...ask.jobs].includes(FINISH); $('handBtn').textContent = has ? 'انضاف لطلبك' : 'ضيفه لطلبي'; $('handBtn').setAttribute('aria-pressed', has);
}
const fit = i => { i.style.width = `${Math.max(i.value.length, (i.placeholder || '').length * .8, 2) * .56 + .5}em`; };
$('place').addEventListener('change', e => { ask.place = e.target.value; const k = Object.keys(KINDS).find(x => KINDS[x].places.includes(ask.place)); if (k !== ask.kind) { ask.kind = k; ask.jobs = new Set([...ask.jobs].filter(j => KINDS[k].jobs.includes(j))); if (!ask.jobs.size) ask.jobs.add(KINDS[k].jobs[0]); } draw(); });
$('day').addEventListener('change', e => { ask.day = +e.target.value; draw(); });
$('time').addEventListener('change', e => { ask.time = +e.target.value; draw(); });
$('hood').addEventListener('change', e => { ask.hood = e.target.value; draw(); clear('hood'); if (ask.hood === '*') $('hoodOther').focus(); });
$('range').addEventListener('input', e => { ask.area = spread(+e.target.value); $('area').value = ask.area; fit($('area')); e.target.style.setProperty('--at', e.target.value + '%'); clear('area'); });
$('area').addEventListener('input', e => { const n = e.target.value.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, ''); e.target.value = n; ask.area = +n; fit(e.target); $('range').value = unspread(ask.area || 50); $('range').style.setProperty('--at', $('range').value + '%'); clear('area'); });
$('hoodOther').addEventListener('input', e => { fit(e.target); clear('hood'); });
$('name').addEventListener('input', e => { fit(e.target); clear('name'); });

/* ---------- sending ---------- */
const hood = () => ask.hood === '*' ? $('hoodOther').value.trim() : ask.hood;
const RULES = {
  jobs: ['اختر خدمة وحدة على الأقل.', () => ask.jobs.size, () => $('picked')],
  area: ['اكتب المساحة التقريبية بالمتر.', () => ask.area > 0, () => $('area')],
  hood: ['اختر الحي عشان نعرف المشوار.', () => hood(), () => ask.hood === '*' ? $('hoodOther') : $('hood')],
  name: ['اكتب اسمك عشان نعرف نناديك.', () => $('name').value.trim(), () => $('name')]
};
const wrong = new Set();
function errors() {
  $('errs').innerHTML = Object.keys(RULES).filter(k => wrong.has(k)).map(k => `<li>${RULES[k][0]}</li>`).join('');
  $('s-hood').classList.toggle('bad', wrong.has('hood')); $('picked').classList.toggle('bad', wrong.has('jobs'));
  [['area', 'area'], ['name', 'name'], ['hoodOther', 'hood']].forEach(([i, k]) => $(i).toggleAttribute('aria-invalid', wrong.has(k)));
}
function clear(k) { if (wrong.delete(k)) errors(); }
const message = () => [`طلب تنظيف جديد من الموقع`, '', `الاسم: ${$('name').value.trim()}`, `المكان: ${ask.place}، حوالي ${ask.area} متر`, `الخدمات: ${[...ask.jobs].join('، ')}`, `الموعد: ${dayName(ask.day)}، ${SHOP.times.find(t => t[1] === ask.time)[0]}`, `الحي: ${hood()}`].join('\n');
$('form').addEventListener('submit', e => {
  e.preventDefault(); wrong.clear(); Object.keys(RULES).forEach(k => { if (!RULES[k][1]()) wrong.add(k); }); errors();
  const first = Object.keys(RULES).find(k => wrong.has(k)); if (first) { RULES[first][2]().focus(); return; }
  if (!times(ask.day).some(t => t[1] === ask.time)) { if (!times(ask.day).length) ask.day++; draw(); }
  $('msg').textContent = message(); $('send').href = `https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent(message())}`; $('sheet').showModal();
});
$('back').addEventListener('click', () => $('sheet').close());
$('sheet').addEventListener('click', e => { if (e.target === $('sheet')) $('sheet').close(); });

/* ---------- top bar ---------- */
let y0 = scrollY;
addEventListener('scroll', () => { const y = scrollY; if (Math.abs(y - y0) < 6) return; $('bar').classList.toggle('away', y > y0 && y > innerHeight * .8); $('bar').classList.toggle('solid', y > 40); y0 = y; }, { passive: true });

if (!times(0).length) ask.day = 1;
$('range').value = unspread(ask.area); all('.fill').forEach(fit); draw();
