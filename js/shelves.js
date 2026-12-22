// Book and cassette spines, drawing the shelves
// ---------- spines & covers ----------
function spineHTML(it, styleOverride) {
  const style = styleOverride || it.spine || (it.type === 'book' ? settings.bookStyle : settings.filmStyle);
  const t = it.tc || textColor(it.color);
  const tip = `${esc(it.title)}${it.creator ? ' — ' + esc(it.creator) : ''}`;
  if (it.type === 'book') {
    const hasA = AUTH.includes(style) && it.creator;
    return `<button class="spine bk s-${style}${hasA ? ' has-a' : ''}" data-id="${it.id}" style="--c:${it.color};--t:${t};width:${bookW(it)}px" title="${tip}"><span class="sp-t">${esc(it.title)}</span>${hasA ? `<span class="sp-a">${esc(trunc(it.creator, 22))}</span>` : ''}</button>`;
  }
  return `<button class="spine cs s-${style}" data-id="${it.id}" style="--c:${it.color};--t:${t}" title="${tip}"><span class="cs-label"><span class="cs-t">${esc(it.title)}</span></span></button>`;
}
function coverHTML(it) {
  const t = it.tc || textColor(it.color);
  if (it.type === 'book') return `<div class="cover" style="--c:${it.color};--t:${t}"><div class="cv-t">${esc(it.title)}</div><div class="cv-a">${esc(it.creator)}</div></div>`;
  return `<div class="cover film" style="--c:${it.color};--t:${t}"><div class="lab"><b>${esc(it.title)}</b><span>${esc(it.creator)}</span></div></div>`;
}

// ---------- shelves ----------
function syncSeg() { $$('#shelfSeg button').forEach(b => b.classList.toggle('on', b.dataset.shelf === shelf)); }
function renderShelf(type) {
  const block = document.querySelector(`.shelf-block[data-type="${type}"]`);
  const list = items.filter(i => i.type === type);
  const now = list.filter(i => i.status === 'now').sort(byDateDesc);
  const done = list.filter(i => i.status === 'done').sort(byDateDesc);
  const isBook = type === 'book';
  block.querySelector('.cnt').textContent = `${now.length} in progress · ${done.length} finished`;
  block.querySelector('.lb-now').textContent = isBook ? 'Reading' : 'Watching';
  block.querySelector('.lb-a').textContent = isBook ? 'Read' : 'Watched';
  const lbB = block.querySelector('.lb-b');
  if (lbB) lbB.textContent = 'Plants';
  const rNow = block.querySelector('.r-now'), rA = block.querySelector('.r-a'), rB = block.querySelector('.r-b');
  rNow.innerHTML = now.length ? now.map(i => spineHTML(i)).join('')
    : `<span class="ghost">${isBook ? 'nothing open right now' : 'nothing playing right now'}</span>`;

  // pack finished items into the two lower rows, left to right, newest first
  const W = rA.clientWidth - 24;
  const rows = [[], []];
  let r = 0, used = 0;
  done.forEach(it => {
    const w = spineW(it) + 4;
    
    rows[r].push(it);
    used += w;
  });
  rA.innerHTML = rows[0].length ? rows[0].map(i => spineHTML(i)).join('')
    : `<span class="ghost">${isBook ? 'finished books line up here' : 'watched films line up here'}</span>`;
  if (isBook) rA.insertAdjacentHTML('afterbegin', notebookHTML());
  if (rB) rB.innerHTML = plantsHTML(type);
}
function render() { renderShelf('book'); renderShelf('film'); }

