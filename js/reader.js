// PDF flip book reader
// ---------- PDF reader (flipbook). PDFs stay in this browser (IndexedDB), only page counts are kept in localStorage ----------
const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
const RD = { doc: null, id: null, n: 0, ar: 0.707, mode: '2', page: 1, busy: false, cache: new Map(), H: 0, pw: 0, markT: null, list: [], opening: 0 };
const rdUser = () => (sess && sess.user && sess.user.id) || 'local';
const rdKey = () => 'quiet-hours:reader:' + rdUser();
function rdMeta() {
  let m = null;
  try { m = JSON.parse(localStorage.getItem(rdKey())); } catch (e) {}
  m = m || {}; m.books = m.books || {}; m.archived = m.archived || 0; m.cur = m.cur || null;
  return m;
}
function rdSave(m) { try { localStorage.setItem(rdKey(), JSON.stringify(m)); } catch (e) {} }
// total of distinct pages seen (kept even after a PDF is removed)
function pagesReadTotal() {
  const m = rdMeta();
  return m.archived + Object.values(m.books).reduce((a, b) => a + ((b && b.read) ? b.read.length : 0), 0);
}
function rdDB() {
  return new Promise((ok, bad) => {
    if (!window.indexedDB) return bad(new Error('This browser cannot store PDFs.'));
    const r = indexedDB.open('quiet-hours-reader-' + rdUser(), 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('meta', { keyPath: 'id' }); r.result.createObjectStore('files', { keyPath: 'id' }); };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => bad(r.error || new Error('Could not open storage.'));
  });
}
async function idb(store, op, arg) {
  const db = await rdDB();
  try {
    return await new Promise((ok, bad) => {
      const t = db.transaction(store, op === 'get' || op === 'all' ? 'readonly' : 'readwrite');
      const st = t.objectStore(store);
      const r = op === 'put' ? st.put(arg) : op === 'get' ? st.get(arg) : op === 'delete' ? st.delete(arg) : st.getAll();
      t.oncomplete = () => ok(r.result);
      t.onerror = t.onabort = () => bad(t.error || new Error('Storage error.'));
    });
  } finally { db.close(); }
}
let pdfLibP = null;
function loadPdfJs() {
  if (pdfLibP) return pdfLibP;
  pdfLibP = (async () => {
    if (!window.pdfjsLib) {
      await new Promise((ok, bad) => {
        const s = document.createElement('script'); s.src = PDFJS + 'pdf.min.js';
        s.onload = ok; s.onerror = () => bad(new Error('Could not load the PDF engine. Check your internet connection and try again.'));
        document.head.appendChild(s);
      });
    }
    try {
      const code = await (await fetch(PDFJS + 'pdf.worker.min.js')).text();
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
    } catch (e) { window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js'; }
    return window.pdfjsLib;
  })();
  pdfLibP.catch(() => { pdfLibP = null; });
  return pdfLibP;
}
const rdOpen = () => !$('#reader').hidden;
let rdLay = 'full';
try { rdLay = localStorage.getItem('quiet-hours:rdlayout') === 'side' ? 'side' : 'full'; } catch (e) {}
// full: the whole screen over a blurred room. side: only the shelf side, the desk and window stay visible beside it
function rdPlace() {
  const r = $('#reader'), can = window.innerWidth >= 1000, side = rdLay === 'side' && can;
  r.classList.toggle('side', side);
  if (side) {
    const w = $('.window').getBoundingClientRect(), d = $('.desk').getBoundingClientRect();
    r.style.setProperty('--rdr', Math.max(0, window.innerWidth - Math.min(w.left, d.left) + 14) + 'px');
  }
  $('#rdLayout').hidden = !can;
  $('#rdLayout').textContent = side ? 'Full screen' : 'Side by side';
}
const rdSpreads = () => Math.floor(RD.n / 2) + 1;
const rdSpreadOf = p => (p <= 1 ? 0 : Math.floor(p / 2));
const rdFirstOf = s => (s === 0 ? 1 : 2 * s);
function rdNorm(p) { p = Math.max(1, Math.min(RD.n || 1, Math.round(p) || 1)); return RD.mode === '2' ? rdFirstOf(rdSpreadOf(p)) : p; }
// the pages shown for a first-page number: { L, R } (null = blank)
function rdShown(p) {
  if (RD.mode === '1') return { L: null, R: p };
  const s = rdSpreadOf(p);
  if (s === 0) return { L: null, R: 1 };
  return { L: 2 * s, R: 2 * s + 1 <= RD.n ? 2 * s + 1 : null };
}
function rdTarget(dir) {
  if (RD.mode === '1') { const t = RD.page + dir; return t >= 1 && t <= RD.n ? t : null; }
  const s = rdSpreadOf(RD.page) + dir;
  return s >= 0 && s < rdSpreads() ? rdFirstOf(s) : null;
}
function rdLayout() {
  const st = $('#rdStage'), cols = RD.mode === '2' ? 2 : 1;
  const W = Math.max(120, st.clientWidth - 150), Hm = Math.max(120, st.clientHeight - 24);
  let H = Hm; if (H * RD.ar * cols > W) H = W / (RD.ar * cols);
  RD.H = Math.floor(H); RD.pw = Math.floor(H * RD.ar);
}
async function rdUrl(num) {
  const key = RD.id + ':' + num + '@' + RD.H;
  const hit = RD.cache.get(key);
  if (hit) { RD.cache.delete(key); RD.cache.set(key, hit); return hit.url; }
  const doc = RD.doc;
  const page = await doc.getPage(num);
  const base = page.getViewport({ scale: 1 });
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const vp = page.getViewport({ scale: RD.H * dpr / base.height });
  const cv = document.createElement('canvas'); cv.width = Math.ceil(vp.width); cv.height = Math.ceil(vp.height);
  const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
  await page.render({ canvasContext: cx, viewport: vp }).promise;
  const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.92));
  const url = URL.createObjectURL(blob);
  if (doc !== RD.doc) { URL.revokeObjectURL(url); return url; }
  RD.cache.set(key, { url });
  while (RD.cache.size > 16) { const k = RD.cache.keys().next().value; URL.revokeObjectURL(RD.cache.get(k).url); RD.cache.delete(k); }
  return url;
}
function rdClearCache() { RD.cache.forEach(v => URL.revokeObjectURL(v.url)); RD.cache.clear(); }
const imgTag = u => u ? `<img src="${u}" alt="" draggable="false">` : '';
function slotHTML(cls, left, url) {
  return `<div class="rd-slot ${cls} ${url ? '' : 'empty'}" style="left:${left}px;width:${RD.pw}px;height:${RD.H}px">${imgTag(url)}</div>`;
}
async function rdUrls(nums) { return Promise.all(nums.map(n => (n ? rdUrl(n) : Promise.resolve(null)))); }
function rdBookBox() {
  const b = $('#rdBook'), cols = RD.mode === '2' ? 2 : 1;
  b.style.width = cols * RD.pw + 'px'; b.style.height = RD.H + 'px';
  return b;
}
async function rdRender() {
  if (!RD.doc) return;
  rdLayout();
  const sh = rdShown(RD.page), b = rdBookBox();
  const [ul, ur] = await rdUrls([sh.L, sh.R]);
  if (!RD.doc) return;
  b.innerHTML = RD.mode === '2' ? slotHTML('l', 0, ul) + slotHTML('r', RD.pw, ur) : slotHTML('r', 0, ur);
  rdChrome();
  rdAfterShow();
}
function rdChrome() {
  const sh = rdShown(RD.page), last = sh.R || sh.L || RD.page;
  const label = RD.mode === '2' && sh.L && sh.R ? `Pages ${sh.L}–${sh.R} of ${RD.n}` : `Page ${last} of ${RD.n}`;
  $('#rdPos').textContent = label;
  const r = $('#rdRange'); r.max = RD.n; r.value = RD.page;
  $('#rdPrev').disabled = rdTarget(-1) == null; $('#rdNext').disabled = rdTarget(1) == null;
  $$('#rdMode button').forEach(x => x.classList.toggle('on', x.dataset.m === RD.mode));
}
function rdAfterShow() {
  // keep the place, count the pages as read after a short moment on them
  const m = rdMeta();
  if (RD.id) { m.books[RD.id] = m.books[RD.id] || { read: [] }; m.books[RD.id].page = RD.page; m.books[RD.id].n = RD.n; rdSave(m); }
  clearTimeout(RD.markT);
  const id = RD.id, sh = rdShown(RD.page);
  RD.markT = setTimeout(() => {
    if (id !== RD.id) return;
    const mm = rdMeta(), bk = mm.books[id] = mm.books[id] || { read: [] };
    const have = new Set(bk.read || []);
    [sh.L, sh.R].forEach(p => { if (p) have.add(p); });
    if (have.size !== (bk.read || []).length) { bk.read = [...have].sort((a, b) => a - b); rdSave(mm); renderLibraryIfOpen(); }
  }, 2500);
  // warm up the neighbours
  [rdTarget(1), rdTarget(-1)].forEach(t => { if (t) { const s = rdShown(t); rdUrls([s.L, s.R]).catch(() => {}); } });
}
async function rdFlip(dir) {
  if (RD.busy || !RD.doc) return;
  const to = rdTarget(dir); if (to == null) return;
  RD.busy = true;
  try {
    const from = rdShown(RD.page), nx = rdShown(to), b = rdBookBox(), pw = RD.pw;
    let html, leaf, startT, endT, fade = false;
    if (RD.mode === '2') {
      const [fL, fR, tL, tR] = await rdUrls([from.L, from.R, nx.L, nx.R]);
      if (dir > 0) { html = slotHTML('l', 0, fL) + slotHTML('r', pw, tR); leaf = [fR, tL]; startT = 0; endT = -180; }
      else { html = slotHTML('l', 0, tL) + slotHTML('r', pw, fR); leaf = [tR, fL]; startT = -180; endT = 0; }
      b.innerHTML = html + `<div class="rd-leaf" style="left:${pw}px;width:${pw}px;height:${RD.H}px;transform:rotateY(${startT}deg)"><div class="rd-face f">${imgTag(leaf[0])}</div><div class="rd-face b">${imgTag(leaf[1])}</div></div>`;
    } else {
      const [fR, tR] = await rdUrls([from.R, nx.R]);
      fade = true;
      if (dir > 0) { html = slotHTML('r', 0, tR); leaf = fR; startT = 0; endT = -100; }
      else { html = slotHTML('r', 0, fR); leaf = tR; startT = -100; endT = 0; }
      b.innerHTML = html + `<div class="rd-leaf" style="left:0;width:${pw}px;height:${RD.H}px;transform:rotateY(${startT}deg);opacity:${dir > 0 ? 1 : 0}"><div class="rd-face f">${imgTag(leaf)}</div></div>`;
    }
    const lf = b.querySelector('.rd-leaf');
    void lf.offsetWidth;
    lf.style.transform = `rotateY(${endT}deg)`;
    if (fade) lf.style.opacity = dir > 0 ? 0 : 1;
    await new Promise(r => setTimeout(r, 840));
    RD.page = to;
  } catch (e) { toast('Could not turn the page. ' + (e.message || ''), 4000); }
  RD.busy = false;
  await rdRender();
}
function rdJump(p) { if (!RD.doc || RD.busy) return; RD.page = rdNorm(p); rdRender(); }
function rdSetMode(m) {
  if (m === RD.mode) return;
  RD.mode = m; try { localStorage.setItem('quiet-hours:rdmode', m); } catch (e) {}
  if (RD.doc && !RD.busy) { RD.page = rdNorm(RD.page); rdRender(); } else rdChrome();
}
function rdPlaceholder(html) { $('#rdBook').innerHTML = ''; $('#rdBook').style.width = 'auto'; $('#rdBook').style.height = 'auto'; $('#rdBook').innerHTML = html; }
function rdEmptyHTML(msg) {
  return `<div class="rd-empty"><h3>${msg || 'Your reading room'}</h3><p>Upload a PDF to read it here as a flip book. It stays on this device.</p><button class="rd-btn primary" id="rdPick">Choose a PDF</button></div>`;
}
function rdShowEmpty(msg) {
  RD.doc = null; RD.id = null; RD.n = 0; rdClearCache();
  $('#rdTitle').textContent = 'Reading room';
  rdPlaceholder(rdEmptyHTML(msg));
  const pk = $('#rdPick'); if (pk) pk.onclick = () => $('#rdFile').click();
  $('#rdPos').textContent = ''; $('#rdRange').max = 1; $('#rdRange').value = 1;
  $('#rdPrev').disabled = $('#rdNext').disabled = true;
}
async function rdOpenBook(id) {
  const token = ++RD.opening;
  rdPlaceholder('<div class="muted" style="color:#a9a294">Opening…</div>');
  try {
    const meta = RD.list.find(x => x.id === id);
    const rec = await idb('files', 'get', id);
    if (!rec || !meta) throw new Error('That PDF is not on this device any more.');
    const lib = await loadPdfJs();
    const buf = await rec.blob.arrayBuffer();
    const doc = await lib.getDocument({ data: buf }).promise;
    if (token !== RD.opening) { doc.destroy && doc.destroy(); return; }
    if (RD.doc && RD.doc.destroy) { try { RD.doc.destroy(); } catch (e) {} }
    rdClearCache();
    const first = await doc.getPage(1), vp = first.getViewport({ scale: 1 });
    RD.doc = doc; RD.id = id; RD.n = doc.numPages; RD.ar = vp.width / vp.height;
    const m = rdMeta(); m.cur = id; const bk = m.books[id] = m.books[id] || { read: [] }; rdSave(m);
    RD.page = rdNorm(bk.page || 1);
    $('#rdTitle').textContent = meta.name;
    rdPaintShelf();
    await rdRender();
  } catch (e) {
    if (token !== RD.opening) return;
    rdShowEmpty('Could not open this PDF');
    toast(e.message || 'Could not open this PDF.', 5000);
  }
}
async function rdThumb(doc) {
  try {
    const p = await doc.getPage(1), b = p.getViewport({ scale: 1 }), vp = p.getViewport({ scale: 124 / b.height });
    const cv = document.createElement('canvas'); cv.width = Math.ceil(vp.width); cv.height = Math.ceil(vp.height);
    const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
    await p.render({ canvasContext: cx, viewport: vp }).promise;
    return cv.toDataURL('image/jpeg', 0.7);
  } catch (e) { return ''; }
}
async function rdAdd(files) {
  const pdfs = [...files].filter(f => /pdf$/i.test(f.type) || /\.pdf$/i.test(f.name));
  if (!pdfs.length) { toast('Please choose a PDF file.', 3000); return; }
  let firstId = null;
  for (const f of pdfs) {
    try {
      toast('Adding ' + f.name + '…', 60000);
      const lib = await loadPdfJs();
      const doc = await lib.getDocument({ data: await f.arrayBuffer() }).promise;
      const id = uid(), thumb = await rdThumb(doc);
      const meta = { id, name: f.name.replace(/\.pdf$/i, ''), pages: doc.numPages, size: f.size, added: Date.now(), thumb };
      await idb('files', 'put', { id, blob: f });
      await idb('meta', 'put', meta);
      try { doc.destroy(); } catch (e) {}
      RD.list.push(meta); if (!firstId) firstId = id;
    } catch (e) {
      toast(/quota/i.test(e.message || e.name || '') ? 'Not enough room in this browser to keep that PDF.' : (e.message && !/Invalid PDF/i.test(e.message) ? e.message : 'Could not read ' + f.name + '. Is it a valid PDF?'), 5000);
    }
  }
  $('#toast').hidden = true;
  if (firstId) { rdPaintShelf(); await rdOpenBook(firstId); }
}
function rdPaintShelf() {
  const sh = $('#rdShelf'), m = rdMeta();
  const card = (b, now) => {
    const bk = m.books[b.id] || {}, read = (bk.read || []).length;
    return `<div class="rd-card ${now ? 'now' : ''}" data-id="${b.id}">
      <div class="th" style="${b.thumb ? `background-image:url(${b.thumb})` : ''}"></div>
      <div class="tx"><b>${esc(b.name)}</b><small>${b.pages} pages · ${read} read${bk.page > 1 ? ' · at page ' + bk.page : ''}</small>
      <div class="ac">${now ? '' : '<button class="rd-btn" data-act="read">Read</button>'}<button class="rd-btn danger" data-act="del">Delete</button></div></div></div>`;
  };
  const cur = RD.list.find(b => b.id === RD.id), rest = RD.list.filter(b => b.id !== RD.id).sort((a, b) => b.added - a.added);
  sh.innerHTML = `<h4>Now reading</h4>${cur ? card(cur, true) : '<p class="muted" style="color:#a9a294">Nothing open. Pick one below or upload a PDF.</p>'}
    <h4 style="margin-top:18px">Saved PDFs</h4>${rest.length ? rest.map(b => card(b, false)).join('') : '<p class="muted" style="color:#a9a294">No other PDFs yet.</p>'}
    <p class="muted" style="color:#7d776b;margin-top:14px">PDFs are kept on this device only, they are not uploaded anywhere.</p>`;
}
async function rdDelete(id, btn) {
  if (!btn.dataset.armed) { btn.dataset.armed = '1'; btn.textContent = 'Sure? Click again'; return; }
  try {
    const m = rdMeta(), bk = m.books[id];
    if (bk && bk.read) m.archived += bk.read.length;     // pages already read still count
    delete m.books[id]; if (m.cur === id) m.cur = null; rdSave(m);
    await idb('files', 'delete', id); await idb('meta', 'delete', id);
    RD.list = RD.list.filter(b => b.id !== id);
    if (RD.id === id) { rdShowEmpty('Pick another PDF'); }
    rdPaintShelf(); renderLibraryIfOpen();
  } catch (e) { toast('Could not delete that PDF.', 3000); }
}
async function openReader() {
  $('#reader').hidden = false; rdPlace();
  try { RD.mode = localStorage.getItem('quiet-hours:rdmode') || (window.innerWidth < 760 ? '1' : '2'); } catch (e) { RD.mode = '2'; }
  $('#rdShelf').hidden = true;
  $$('#rdMode button').forEach(x => x.classList.toggle('on', x.dataset.m === RD.mode));
  try { RD.list = await idb('meta', 'all'); } catch (e) { RD.list = []; toast(e.message || 'Could not open storage.', 4000); }
  const m = rdMeta();
  if (RD.doc && RD.id && RD.list.some(b => b.id === RD.id)) { await rdRender(); rdPaintShelf(); return; }
  const cur = RD.list.find(b => b.id === m.cur);
  if (cur) { await rdOpenBook(cur.id); }
  else { rdShowEmpty(); if (RD.list.length) { $('#rdShelf').hidden = false; } rdPaintShelf(); }
}
function closeReader() { $('#reader').hidden = true; clearTimeout(RD.markT); }
function rdReset() {
  closeReader(); RD.opening++; try { RD.doc && RD.doc.destroy(); } catch (e) {}
  RD.doc = null; RD.id = null; RD.n = 0; RD.list = []; rdClearCache();
}
{
  const ob = $('.openbook');
  ob.removeAttribute('aria-hidden'); ob.setAttribute('role', 'button'); ob.setAttribute('tabindex', '0'); ob.title = 'Open the reading room (PDF books)';
  ob.onclick = e => { e.stopPropagation(); openReader(); };
  ob.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openReader(); } };
}
$('#rdClose').onclick = closeReader;
$('#rdShelfBtn').onclick = () => { const s = $('#rdShelf'); s.hidden = !s.hidden; if (!s.hidden) rdPaintShelf(); setTimeout(() => RD.doc && !RD.busy && rdRender(), 30); };
$('#rdUp').onclick = () => $('#rdFile').click();
$('#rdFile').onchange = e => { const f = e.target.files; if (f && f.length) rdAdd(f); e.target.value = ''; };
$('#rdPrev').onclick = () => rdFlip(-1);
$('#rdNext').onclick = () => rdFlip(1);
$('#rdMode').onclick = e => { const b = e.target.closest('button'); if (b) rdSetMode(b.dataset.m); };
$('#rdRange').onchange = e => rdJump(+e.target.value);
$('#rdRange').oninput = e => { const p = +e.target.value; $('#rdPos').textContent = 'Go to page ' + p; };
$('#rdShelf').onclick = e => {
  const btn = e.target.closest('button[data-act]'); if (!btn) return;
  const id = btn.closest('.rd-card').dataset.id;
  if (btn.dataset.act === 'read') rdOpenBook(id); else rdDelete(id, btn);
};
$('#rdStage').addEventListener('click', e => {
  if (!RD.doc || e.target.closest('.rd-nav')) return;
  const r = $('#rdBook').getBoundingClientRect();
  if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) rdFlip(e.clientX < r.left + r.width / 2 && RD.mode === '2' ? -1 : (RD.mode === '1' && e.clientX < r.left + r.width * 0.3 ? -1 : 1));
});
{
  let sx = null;
  $('#rdStage').addEventListener('pointerdown', e => { sx = e.clientX; });
  $('#rdStage').addEventListener('pointerup', e => { if (sx != null && Math.abs(e.clientX - sx) > 60) { e.preventDefault(); rdFlip(e.clientX < sx ? 1 : -1); } sx = null; });
}
document.addEventListener('keydown', e => {
  if (!rdOpen()) return;
  if (e.key === 'Escape') { closeReader(); return; }
  if (/INPUT|TEXTAREA/.test((e.target.tagName || '')) && e.target.type !== 'range') return;
  if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); rdFlip(1); }
  else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); rdFlip(-1); }
  else if (e.key === 'Home') rdJump(1);
  else if (e.key === 'End') rdJump(RD.n);
});
window.addEventListener('resize', () => { if (rdOpen()) { rdPlace(); if (RD.doc && !RD.busy) rdRender(); } });
$('#rdLayout').onclick = () => {
  rdLay = rdLay === 'side' ? 'full' : 'side'; try { localStorage.setItem('quiet-hours:rdlayout', rdLay); } catch (e) {}
  rdPlace(); if (RD.doc && !RD.busy) rdRender();
};
['dragover', 'dragenter'].forEach(t => $('#reader').addEventListener(t, e => { e.preventDefault(); $('#reader').classList.add('drag'); }));
['dragleave', 'drop'].forEach(t => $('#reader').addEventListener(t, e => { e.preventDefault(); $('#reader').classList.remove('drag'); if (t === 'drop' && e.dataTransfer && e.dataTransfer.files.length) rdAdd(e.dataTransfer.files); }));

