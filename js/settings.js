// Settings and button wiring
// ---------- settings ----------
function openSettings() {
  const sample = (type, k, n, idx) => `
    <button class="sample ${settings[type + 'Style'] === k ? 'on' : ''}" data-set="${type}:${k}">
      <div class="shelf-mini">${PAL[type].slice(idx, idx + 3).map((c, j) => spineHTML({ id: 'sample', type, title: n + ' ' + (j + 1), creator: 'Author', len: [200, 280, 340][j], color: c, spine: k }, k)).join('')}</div>
      <span>${n}</span>
    </button>`;
  const sh = openSheet(`
    <h2>Settings</h2>
    <p class="muted">Choose the spine style new items get. Colours are picked per item when you add it.</p>
    <div class="lbl" style="margin-top:16px">Book spines</div>
    <div class="samples">${STYLES.book.map(([k, n], i) => sample('book', k, n, i % 2 ? 3 : 0)).join('')}</div>
    <div class="lbl" style="margin-top:18px">Cassette spines</div>
    <div class="samples">${STYLES.film.map(([k, n], i) => sample('film', k, n, i % 2 ? 2 : 0)).join('')}</div>
    <div class="lbl" style="margin-top:18px">Garden</div>
    <p class="muted">${plantCount()} of 12 plants this year. A plant is gifted on the 1st of each month you have been here, and the garden resets on 1 January. Next gift: ${new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}.</p>
    <button class="btn" id="sGarden">Preview garden${plantPreview === null ? '' : ' (' + plantPreview + ')'}</button>
    <div class="lbl" style="margin-top:18px">Privacy</div>
    <p class="muted">${encOn ? 'Your notes and journal are encrypted in this browser before they are saved. Titles, authors, dates and ratings are not encrypted.' : 'Notes and journal entries are saved as plain text in your account. Turn on encryption so only you can read them.'}</p>
    ${encOn ? '<button class="btn" id="sEnc">Change passphrase</button> <button class="btn" id="sEncOff">Turn off encryption</button>' : '<button class="btn" id="sEnc">Encrypt notes and journal</button>'}
    <div class="actions">
      <button class="btn" id="sExport">Export backup (JSON)</button>
      <button class="btn" id="sImport">Import backup (JSON)</button>
      <span class="sp"></span>
      <span class="muted" style="font-size:12px">Quiet Hours v${APP_VERSION}</span>
      <button class="btn" data-close>Done</button>
    </div>`);
  sh.onclick = e => {
    const b = e.target.closest('[data-set]');
    if (b) { const [t, k] = b.dataset.set.split(':'); settings[t + 'Style'] = k; persist(); render(); openSettings(); return; }
    if (e.target.closest('#sGarden')) { plantPreview = plantPreview === null ? 4 : plantPreview === 4 ? 8 : plantPreview === 8 ? 12 : null; render(); openSettings(); return; }
    if (e.target.closest('#sEncOff')) { openEncOff(); return; }
    if (e.target.closest('#sEnc')) { openEncSetup(); return; }
    if (e.target.closest('#sImport')) { importBackup(); return; }
    if (e.target.closest('#sExport')) saveBlob(new Blob([JSON.stringify({ items, settings, music, journal, playlists, focus }, null, 2)], { type: 'application/json' }), 'quiet-hours-backup.json');
  };
}

// ---------- wiring ----------
$$('.row').forEach(r => r.addEventListener('click', e => { const s = e.target.closest('.spine[data-id]'); if (s) openDetail(s.dataset.id); }));
$('#fab').onclick = () => openForm();
$('#laptop').onclick = () => openMusic();
$('#settingsBtn').onclick = openSettings;
$('#profileBtn').onclick = openLibrary;
$('#libClose').onclick = () => { $('#library').hidden = true; };
$('#libSearch').oninput = e => { libFilter.q = e.target.value.trim().toLowerCase(); renderLibrary(); };
$('#libType').onclick = e => { const b = e.target.closest('button'); if (!b) return; libFilter.type = b.dataset.v; $$('#libType button').forEach(x => x.classList.toggle('on', x === b)); renderLibrary(); };
$('#libStatus').onclick = e => { const b = e.target.closest('button'); if (!b) return; libFilter.status = b.dataset.v; $$('#libStatus button').forEach(x => x.classList.toggle('on', x === b)); renderLibrary(); };
$('#libBody').onclick = e => { const tr = e.target.closest('tr[data-id]'); if (tr) openDetail(tr.dataset.id); };
$('#repMonth').onchange = showReport;
$('#repDownload').onclick = () => reportPNG((blob, svg) => {
  if (!blob) return msg('Could not build the PNG.');
  saveBlob(blob, `quiet-hours-${$('#repMonth').value}.png`);
});
$('#repCopyPng').onclick = () => reportPNG(async blob => {
  if (!blob) return msg('Could not build the PNG.');
  try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); msg('PNG copied to the clipboard.'); }
  catch (e) { msg('Copying is not allowed in this view. Use Download PNG or Copy SVG.'); }
});
$('#repCopySvg').onclick = async () => {
  const svg = buildReport($('#repMonth').value || todayISO().slice(0, 7));
  try { await navigator.clipboard.writeText(svg); msg('SVG copied to the clipboard.'); }
  catch (e) { msg('Copying is not allowed in this view. Use Download PNG.'); }
};
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeSheet(); $('#library').hidden = true; toggleFocus(false); }
});
let winBox = null;
function fitDesk() {
  let s;
  if (window.innerWidth < 1120) s = Math.min(1, (window.innerWidth - 40) / 440);
  else s = Math.max(0.5, Math.min(1, (window.innerHeight - 96 - 24 - 150) / 230));
  const rs = document.documentElement.style;
  rs.setProperty('--ds', s.toFixed(3));
  // focus mode keeps the normal size of the window and the desk, they only move to the middle
  if (!document.body.classList.contains('focus')) {
    const r = $('.window').getBoundingClientRect();
    if (r.width > 40 && r.height > 40) winBox = { w: r.width, h: r.height };
  }
  const vh = window.innerHeight, gap = 14;
  const fw = winBox ? winBox.w : 440 * s;
  const fh = winBox ? Math.min(winBox.h, vh - gap - 230 * s - 16) : 200;
  const top0 = Math.max(8, (vh - (fh + gap + 230 * s)) / 2);
  rs.setProperty('--fz', s.toFixed(3));
  rs.setProperty('--fw', fw.toFixed(1) + 'px');
  rs.setProperty('--fh', fh.toFixed(1) + 'px');
  rs.setProperty('--wt', top0.toFixed(1) + 'px');
  rs.setProperty('--dy', ((top0 + fh + gap + 115 * s) / vh * 100).toFixed(2) + '%');
}
window.addEventListener('resize', () => { fitDesk(); render(); rainSetup(); });

