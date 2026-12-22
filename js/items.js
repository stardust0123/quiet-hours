// Add / edit form and item details
// ---------- modal helpers ----------
function openSheet(html) { $('#sheet').innerHTML = html; $('#modal').hidden = false; return $('#sheet'); }
function closeSheet() { $('#modal').hidden = true; $('#sheet').innerHTML = ''; }
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal' || e.target.closest('[data-close]')) closeSheet(); });

// ---------- add / edit form ----------
function openForm(item) {
  const editing = !!item;
  const d = item ? { ...item } : { id: uid(), type: shelf, title: '', creator: '', status: 'now', stars: 0, notes: '', len: '', date: todayISO(), spine: null, color: null };
  if (!d.spine) d.spine = d.type === 'book' ? settings.bookStyle : settings.filmStyle;
  if (!d.color) d.color = PAL[d.type][0];

  const sh = openSheet(`
    <h2>${editing ? 'Edit' : 'Add to shelf'}</h2>
    <div class="seg" data-k="type"><button data-v="book">Book</button><button data-v="film">Film</button></div>
    <label class="field"><span>Title</span><input id="fTitle" value="${esc(d.title)}" placeholder="Title"></label>
    <div class="grid2">
      <label class="field"><span id="fCL"></span><input id="fCreator" value="${esc(d.creator)}"></label>
      <label class="field"><span id="fLL"></span><input id="fLen" type="number" min="0" value="${esc(d.len)}"></label>
    </div>
    <div class="grid2">
      <div class="field"><span>Status</span><div class="seg" data-k="status"><button data-v="now"></button><button data-v="done"></button></div></div>
      <label class="field"><span>Date</span><input id="fDate" type="date" value="${d.date}"></label>
    </div>
    <div class="field"><span>Rating</span><div class="stars" id="fStars"></div></div>
    <label class="field"><span>Notes</span><textarea id="fNotes" rows="3">${esc(d.notes)}</textarea></label>
    <div class="field"><span>Pattern</span><div class="pats" id="fStyles"></div></div>
    <div class="field"><span id="fColL">Book colour</span><div class="swatches" id="fColors"></div><label class="cust">Custom <input type="color" id="fCC"></label></div>
    <div class="field"><span>Text colour</span><div class="swatches" id="fTexts"></div><label class="cust">Custom <input type="color" id="fTC"></label></div>
    <div class="preview" id="fPrev"></div>
    <div class="actions">
      ${editing ? '<button class="btn danger" id="fDel">Delete</button>' : ''}
      <span class="sp"></span>
      <button class="btn" data-close>Cancel</button>
      <button class="btn primary" id="fSave">Save to shelf</button>
    </div>`);

  const q = s => sh.querySelector(s);
  const L = { book: { c: 'Author', l: 'Pages', s: ['Reading', 'Read'] }, film: { c: 'Director', l: 'Runtime (min)', s: ['Watching', 'Watched'] } };

  function readInputs() {
    d.title = q('#fTitle').value.trim();
    d.creator = q('#fCreator').value.trim();
    d.len = q('#fLen').value;
    d.date = q('#fDate').value || todayISO();
    d.notes = q('#fNotes').value;
  }
  function previewHTML() { return spineHTML({ ...d, title: d.title || 'Untitled', creator: d.creator }, d.spine); }
  function paint() {
    const cfg = L[d.type];
    q('#fCL').textContent = cfg.c;
    q('#fColL').textContent = d.type === 'book' ? 'Book colour' : 'Cassette colour';
    q('#fLL').textContent = cfg.l;
    $$('[data-k="type"] button', sh).forEach(b => b.classList.toggle('on', b.dataset.v === d.type));
    $$('[data-k="status"] button', sh).forEach(b => {
      b.textContent = cfg.s[b.dataset.v === 'now' ? 0 : 1];
      b.classList.toggle('on', b.dataset.v === d.status);
    });
    q('#fStars').innerHTML = starsHTML(d.stars);
    q('#fStyles').innerHTML = STYLES[d.type].map(([k, n]) => `<button class="pat ${d.spine === k ? 'on' : ''}" data-st="${k}" title="${n}">${spineHTML({ ...d, id: 'pv', title: d.title || n, creator: d.creator || 'Author' }, k).replace(/^<button/, '<div').replace(/button>$/, 'div>')}</button>`).join('');
    q('#fColors').innerHTML = PAL[d.type].map(c => `<button class="sw ${d.color === c ? 'on' : ''}" data-c="${c}" style="background:${c}" aria-label="${c}"></button>`).join('');
    q('#fCC').value = d.color;
    q('#fTexts').innerHTML = `<button class="chip ${!d.tc ? 'on' : ''}" data-t="">Auto</button>` + TEXTC.map(c => `<button class="sw ${d.tc === c ? 'on' : ''}" data-t="${c}" style="background:${c}" aria-label="${c}"></button>`).join('');
    q('#fTC').value = d.tc || textColor(d.color);
    q('#fPrev').innerHTML = previewHTML();
  }

  sh.addEventListener('input', () => { readInputs(); q('#fPrev').innerHTML = previewHTML(); });
  q('[data-k="type"]').onclick = e => {
    const b = e.target.closest('button'); if (!b || b.dataset.v === d.type) return;
    readInputs();
    d.type = b.dataset.v;
    d.spine = d.type === 'book' ? settings.bookStyle : settings.filmStyle;
    d.color = PAL[d.type][0];
    d.tc = '';
    paint();
  };
  q('[data-k="status"]').onclick = e => { const b = e.target.closest('button'); if (!b) return; readInputs(); d.status = b.dataset.v; paint(); };
  q('#fStars').onclick = e => { const s = e.target.closest('[data-s]'); if (!s) return; const v = +s.dataset.s; d.stars = d.stars === v ? 0 : v; paint(); };
  q('#fStyles').onclick = e => { const b = e.target.closest('[data-st]'); if (!b) return; readInputs(); d.spine = b.dataset.st; paint(); };
  q('#fColors').onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; readInputs(); d.color = b.dataset.c; paint(); };
  q('#fTexts').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; readInputs(); d.tc = b.dataset.t; paint(); };
  q('#fCC').oninput = e => { d.color = e.target.value; paint(); };
  q('#fTC').oninput = e => { d.tc = e.target.value; paint(); };

  q('#fSave').onclick = () => {
    readInputs();
    if (!d.title) { const t = q('#fTitle'); t.style.borderColor = '#c0392b'; t.focus(); return; }
    const rec = { ...d, len: d.len === '' ? '' : +d.len };
    const i = items.findIndex(x => x.id === d.id);
    if (i >= 0) items[i] = rec; else items.push(rec);
    persist(); closeSheet(); shelf = rec.type; render(); renderLibraryIfOpen();
  };
  if (editing) {
    const del = q('#fDel');
    del.onclick = () => {
      if (!del.dataset.armed) { del.dataset.armed = '1'; del.textContent = 'Click again to delete'; return; }
      items = items.filter(x => x.id !== d.id);
      persist(); closeSheet(); render(); renderLibraryIfOpen();
    };
  }
  paint();
}

// ---------- detail ----------
function openDetail(id) {
  const it = items.find(x => x.id === id); if (!it) return;
  const isBook = it.type === 'book';
  const open = it.status === 'now';
  const sh = openSheet(`
    <div class="detail">
      <div>
        ${coverHTML(it)}
        <div class="muted" style="margin-top:12px">${it.status === 'done' ? 'Finished' : 'Started'} ${fmtDate(it.date)}</div>
      </div>
      <div>
        <div class="tag">${isBook ? 'Book' : 'Film'} · ${statusLabel(it)}</div>
        <h2 class="serif" style="font-size:30px;margin:6px 0 0;line-height:1.15">${esc(it.title)}</h2>
        <div class="by">${esc(it.creator)}</div>
        <div class="meta">
          ${it.len ? `<span>${it.len} ${isBook ? 'pages' : 'min'}</span>` : ''}
          <span class="stars" id="dStars">${starsHTML(it.stars)}</span>
        </div>
        <label class="field"><span>Notes</span><textarea id="dNotes" rows="5">${esc(it.notes)}</textarea></label>
        <div class="actions">
          <button class="btn primary" id="dToggle">${open ? (isBook ? 'Mark as read' : 'Mark as watched') : (isBook ? 'Mark as reading' : 'Mark as watching')}</button>
          <button class="btn" id="dEdit">Edit</button>
          <span class="sp"></span>
          <button class="btn danger" id="dDel">Delete</button>
        </div>
      </div>
    </div>`);
  $('#dStars', sh).onclick = e => {
    const s = e.target.closest('[data-s]'); if (!s) return;
    const v = +s.dataset.s;
    it.stars = it.stars === v ? 0 : v;
    persist(); render(); openDetail(id);
  };
  $('#dNotes', sh).onchange = e => { it.notes = e.target.value; persist(); };
  $('#dToggle', sh).onclick = () => {
    it.status = it.status === 'done' ? 'now' : 'done';
    it.date = todayISO();
    persist(); render(); renderLibraryIfOpen(); openDetail(id);
  };
  $('#dEdit', sh).onclick = () => openForm(it);
  const del = $('#dDel', sh);
  del.onclick = () => {
    if (!del.dataset.armed) { del.dataset.armed = '1'; del.textContent = 'Click again to delete'; return; }
    items = items.filter(x => x.id !== id);
    persist(); closeSheet(); render(); renderLibraryIfOpen();
  };
}

