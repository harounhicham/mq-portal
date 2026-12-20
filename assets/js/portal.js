(() => {
'use strict';
const $ = s => document.querySelector(s);
const KEY = 'mq-portal:v1', THEMES = ['auto', 'light', 'dark', 'contrast'];
const LBL = { auto: '🌓 تلقائي', light: '☀ نهاري', dark: '🌙 ليلي', contrast: '◐ تباين عالٍ' };
let data, flat = [], mod = 'all', term = '', cur = null, loadTimer;
let st = { done: {}, last: null, theme: 'auto' };
try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (_) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (_) {} };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s || '').toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
const ready = l => l.status !== 'draft';
const mq = matchMedia('(prefers-color-scheme: dark)');

/* ---------- theme ---------- */
const effTheme = () => st.theme === 'auto' ? (mq.matches ? 'dark' : 'light') : st.theme;
function applyTheme() {
  document.documentElement.dataset.theme = effTheme();
  $('#themeBtn').textContent = LBL[st.theme];
  const f = $('#stage iframe');
  if (f && f.contentWindow) f.contentWindow.postMessage({ type: 'theme', theme: effTheme() }, '*');
}
mq.addEventListener('change', applyTheme);

/* ---------- progress ---------- */
function progress() {
  const r = flat.filter(ready), d = r.filter(l => st.done[l.id]).length;
  const p = r.length ? Math.round(d / r.length * 100) : 0;
  $('#progBar').style.width = p + '%';
  $('#progTxt').textContent = `${d}/${r.length} · ${p}٪`;
  $('.prog').setAttribute('aria-valuenow', p);
}

/* ---------- list ---------- */
function renderChips() {
  const items = [{ id: 'all', code: 'كل المقاييس' }, ...data.modules];
  $('#chips').innerHTML = items.map(m =>
    `<button type="button" data-m="${esc(m.id)}" aria-pressed="${m.id === mod}">${esc(m.code)}</button>`).join('');
}
function renderList() {
  const t = norm(term);
  let html = '', n = 0;
  for (const m of data.modules) {
    if (mod !== 'all' && m.id !== mod) continue;
    const ls = m.lessons.filter(l => !t || norm([l.title, l.titleFr, l.opi, m.code, m.titleAr, (l.tags || []).join(' ')].join(' ')).includes(t));
    if (!ls.length) continue;
    const rd = m.lessons.filter(ready), dn = rd.filter(l => st.done[l.id]).length;
    html += `<h2 class="mh">${esc(m.code)} – ${esc(m.titleAr)}<small>${dn}/${rd.length} مكتمل${m.hours ? ' · ' + m.hours + ' س' : ''}</small></h2>`;
    for (const l of ls) {
      n++;
      const dr = !ready(l);
      html += `<button type="button" class="item" data-id="${esc(l.id)}" ${dr ? 'disabled' : ''} ${cur && cur.id === l.id ? 'aria-current="true"' : ''}>
        <span class="t">${l.seq ? l.seq + '. ' : ''}${esc(l.title)}</span>
        ${dr ? '<span class="badge">قيد الإعداد</span>' : st.done[l.id] ? '<span class="ok" aria-label="مكتمل">✓</span>' : ''}</button>`;
    }
  }
  $('#list').innerHTML = n ? html : '<p class="empty">لا توجد نتائج مطابقة. جرّب كلمة أقصر أو اختر «كل المقاييس».</p>';
}

/* ---------- viewer ---------- */
function showErr(l, why) {
  $('#stage').innerHTML = `<div class="msg err" role="alert"><h2>تعذّر تحميل الدرس</h2>
    <p>${esc(why)}</p><p>تأكد من وجود الملف <code>${esc(l.file)}</code> ثم أعد المحاولة.</p>
    <div class="row" style="justify-content:center"><button type="button" id="retry">إعادة المحاولة</button>
    <a class="btn" href="${esc(l.file)}" target="_blank" rel="noopener">فتح الملف مباشرة</a></div></div>`;
  $('#retry').onclick = () => open(l.id, true);
}
async function open(id, force) {
  const l = flat.find(x => x.id === id);
  if (!l || !ready(l)) return;
  if (cur && cur.id === id && !force) return;
  cur = l; st.last = id; save();
  clearTimeout(loadTimer);
  history.replaceState(null, '', '#' + id);
  document.body.classList.remove('menu'); $('#menuBtn').setAttribute('aria-expanded', 'false');
  $('#bar').hidden = false;
  $('#curTitle').textContent = `${l.mod.code} · ${l.title}`;
  $('#openBtn').href = l.file;
  updBar(); renderList();
  const stage = $('#stage');
  stage.innerHTML = '<div class="msg"><p>جارٍ تحميل الدرس…</p></div>';
  if (location.protocol !== 'file:') {
    try { const r = await fetch(l.file, { method: 'HEAD', cache: 'no-cache' }); if (!r.ok) throw 0; }
    catch (_) { if (cur === l) showErr(l, 'الملف غير موجود أو لا يمكن الوصول إليه.'); return; }
  }
  if (cur !== l) return;
  const f = document.createElement('iframe');
  f.title = l.title;
  f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-modals allow-popups allow-downloads');
  f.setAttribute('allow', 'fullscreen');
  f.onload = () => { clearTimeout(loadTimer); applyTheme(); };
  f.onerror = () => showErr(l, 'أبلغ المتصفح عن خطأ أثناء التحميل.');
  f.src = l.file;
  stage.innerHTML = ''; stage.appendChild(f);
  loadTimer = setTimeout(() => { if (cur === l && !f.dataset.ok) showErr(l, 'استغرق التحميل وقتاً أطول من المعتاد.'); }, 15000);
  addEventListener('message', function h(e) { if (e.source === f.contentWindow && e.data && e.data.type === 'lesson-ready') { f.dataset.ok = 1; clearTimeout(loadTimer); removeEventListener('message', h); } });
}
function seqList() { return flat.filter(ready); }
function step(d) {
  const s = seqList(); if (!s.length) return;
  const i = cur ? s.findIndex(x => x.id === cur.id) : -1;
  const n = s[i + d]; if (n) open(n.id);
}
function updBar() {
  if (!cur) return;
  const s = seqList(), i = s.findIndex(x => x.id === cur.id);
  $('#prevBtn').disabled = i <= 0; $('#nextBtn').disabled = i >= s.length - 1;
  const d = !!st.done[cur.id];
  $('#doneBtn').setAttribute('aria-pressed', d);
  $('#doneBtn').textContent = d ? '☑ تم إتمام الدرس' : '☐ أتممت الدرس';
}
function toggleDone() {
  if (!cur) return;
  st.done[cur.id] = !st.done[cur.id]; if (!st.done[cur.id]) delete st.done[cur.id];
  save(); updBar(); renderList(); progress();
}
function fullscreen() {
  const s = $('#stage');
  if (document.fullscreenElement) document.exitFullscreen();
  else if (cur && s.requestFullscreen) s.requestFullscreen().catch(() => {});
}
function toggleMenu(on) {
  const b = document.body.classList.toggle('menu', on);
  $('#menuBtn').setAttribute('aria-expanded', b);
  if (b) $('#q').focus();
}
function printLesson() {
  const f = $('#stage iframe');
  try { f.contentWindow.focus(); f.contentWindow.print(); } catch (_) { window.open(cur.file, '_blank'); }
}

/* ---------- JSON generator ---------- */
function genJSON() {
  const f = $('#gf'), v = n => f.elements[n].value.trim();
  const tags = v('tags').split(/[,،]/).map(s => s.trim()).filter(Boolean);
  const lesson = { id: v('id'), seq: +v('seq') || undefined, title: v('title'), titleFr: v('titleFr') || undefined,
    opi: v('opi') || undefined, duration: v('duration') || undefined, file: v('file'), status: v('status'), tags: tags.length ? tags : undefined };
  $('#hint').textContent = flat.some(l => l.id === lesson.id) ? '⚠ هذا المعرّف مستعمل مسبقاً، اختر غيره.' :
    `الصق الناتج داخل مصفوفة lessons للمقياس «${v('module')}» في data/curriculum.json.`;
  $('#out').value = JSON.stringify(lesson, null, 2);
}
async function copyOut() {
  const t = $('#out').value; if (!t) return;
  try { await navigator.clipboard.writeText(t); }
  catch (_) { $('#out').select(); document.execCommand('copy'); }
  $('#copyBtn').textContent = 'تم النسخ ✓'; setTimeout(() => $('#copyBtn').textContent = 'نسخ إلى الحافظة', 1500);
}

/* ---------- init ---------- */
async function init() {
  applyTheme();
  try {
    const r = await fetch('data/curriculum.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error(r.status);
    data = await r.json();
  } catch (_) {
    $('#stage').innerHTML = '<div class="msg err" role="alert"><h2>تعذّر تحميل الفهرس</h2><p>شغّل البوابة عبر خادم محلي: <code>python -m http.server 8000</code> ثم افتح <code>http://localhost:8000</code>. المتصفح يمنع قراءة JSON من <code>file://</code>.</p></div>';
    return;
  }
  const inst = data.institution || {};
  $('#siteTitle').textContent = data.title || 'بوابة الدروس التفاعلية';
  $('#siteSub').textContent = [inst.specialty, inst.center].filter(Boolean).join(' – ');
  document.title = $('#siteTitle').textContent;
  flat = data.modules.flatMap(m => m.lessons.map(l => ({ ...l, mod: m })));
  $('#gf').elements.module.innerHTML = data.modules.map(m => `<option value="${esc(m.id)}">${esc(m.code)} – ${esc(m.titleAr)}</option>`).join('');
  renderChips(); renderList(); progress();
  const h = location.hash.slice(1), start = flat.find(l => l.id === h && ready(l)) || flat.find(l => l.id === st.last && ready(l));
  if (start) open(start.id); else if (matchMedia('(max-width:60rem)').matches) toggleMenu(true);
}

if (!document.fullscreenEnabled || /iPhone|iPod/.test(navigator.userAgent)) $('#fsBtn').hidden = true;
$('#menuBtn').onclick = () => toggleMenu();
document.addEventListener('click', e => { if (document.body.classList.contains('menu') && !e.target.closest('#side,#menuBtn,.item')) toggleMenu(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('menu')) { toggleMenu(false); $('#menuBtn').focus(); } });
$('#themeBtn').onclick = () => { st.theme = THEMES[(THEMES.indexOf(st.theme) + 1) % THEMES.length]; save(); applyTheme(); };
$('#q').oninput = e => { term = e.target.value; renderList(); };
$('#chips').onclick = e => { const b = e.target.closest('button'); if (b) { mod = b.dataset.m; renderChips(); renderList(); } };
$('#list').onclick = e => { const b = e.target.closest('.item'); if (b) open(b.dataset.id); };
$('#prevBtn').onclick = () => step(-1); $('#nextBtn').onclick = () => step(1);
$('#doneBtn').onclick = toggleDone; $('#fsBtn').onclick = fullscreen; $('#printBtn').onclick = printLesson;
$('#resetBtn').onclick = () => { if (confirm('سيُمسح تقدّمك المحفوظ في هذا المتصفح. المتابعة؟')) { st.done = {}; save(); renderList(); updBar(); progress(); } };
$('#genBtn').onclick = () => { $('#dlg').showModal(); genJSON(); };
$('#gf').addEventListener('input', genJSON);
$('#copyBtn').onclick = copyOut;
addEventListener('hashchange', () => { const l = flat.find(x => x.id === location.hash.slice(1)); if (l) open(l.id); });
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || $('#dlg').open) return;
  const k = e.key;
  if (k === '/') { e.preventDefault(); $('#q').focus(); }
  else if (k === ']') step(1); else if (k === '[') step(-1);
  else if (k === 'f') fullscreen(); else if (k === 'c') toggleDone();
});
init();
})();
