// Corner music player and the journal notebook
// ---------- music keeps playing in a corner player; journal notebook ----------
let ytCur = null, ytVol = 70, ytListId = null, ytVid = null, ytLoop = false, ytShuf = false, ytPaused = false;
let ytCustom = false, ytQueue = [], ytQi = 0, ytTitle = '', ytEndedAt = 0;
try { ytLoop = localStorage.getItem('quiet-hours:mloop') === '1'; ytShuf = localStorage.getItem('quiet-hours:mshuf') === '1'; } catch (e) {}
function ytListOf(u) { const m = String(u).match(/[?&]list=([\w-]+)/); return m ? m[1] : null; }
try { const mv = parseInt(localStorage.getItem('quiet-hours:mvol')); if (!isNaN(mv)) ytVol = Math.max(0, Math.min(100, mv)); } catch (e) {}
function ytCmd(func, args) {
  const f = $('#ytFrame');
  if (!f || !ytCur || !f.contentWindow) return;
  try { f.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args: args || [] }), '*'); } catch (e) {}
}
function ytListen() {
  const f = $('#ytFrame');
  if (!f || !ytCur || !f.contentWindow) return;
  try { f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*'); } catch (e) {}
}
function ytApplyVol() { ytCmd('setVolume', [ytVol]); }
function ytApplyMode() { if (ytListId) { ytCmd('setLoop', [ytLoop]); ytCmd('setShuffle', [ytShuf]); } }
function setMusicVol(v) {
  ytVol = v;
  try { localStorage.setItem('quiet-hours:mvol', v); } catch (e) {}
  ytApplyVol();
}
const GENERIC = /^(Track|Song|Playlist) \d+$/;
const songByVid = id => music.find(m => m.id === id && !m.list);
const labelOf = id => { const s = songByVid(id); return s && s.label && !GENERIC.test(s.label) ? s.label : ''; };
const shuffled = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

// the corner pill and the open music window show the same state
function ytPaint() {
  const multi = !!ytListId || (ytCustom && ytQueue.length > 1);
  const lab = $('#ytLabel'); if (lab) lab.textContent = '♪ ' + (ytTitle || 'Playing');
  const pp = $('#ytPP'); if (pp) { pp.textContent = ytPaused ? '▶' : '❚❚'; pp.title = ytPaused ? 'Continue' : 'Pause'; }
  const nx = $('#ytNext'), pv = $('#ytPrev'); if (nx) nx.hidden = !multi; if (pv) pv.hidden = !multi;
  const nt = $('#npTitle'); if (nt) nt.textContent = ytTitle || 'Playing';
  const np = $('#npPP'); if (np) np.textContent = ytPaused ? '▶ Continue' : '❚❚ Pause';
}
function ytOnLoad() { [300, 1200, 2800].forEach(ms => setTimeout(() => { ytListen(); ytApplyVol(); ytApplyMode(); }, ms)); }
function playYT(id, list) {
  ytCustom = false; ytQueue = [];
  ytVid = id || null; ytListId = list || null; ytCur = ytListId || ytVid; ytPaused = false;
  ytTitle = (!list && id && labelOf(id)) || (list && (music.find(m => m.list === list) || {}).label) || '';
  const f = $('#ytFrame');
  let q = 'autoplay=1&playsinline=1&enablejsapi=1';
  const path = id || 'videoseries';
  if (list) { q += '&list=' + list; if (ytLoop) q += '&loop=1'; }
  else if (ytLoop) q += '&loop=1&playlist=' + id;
  f.onload = () => { ytOnLoad(); if (ytListId && ytShuf) setTimeout(() => ytCmd('nextVideo'), 1800); };
  f.src = 'https://www.youtube-nocookie.com/embed/' + path + '?' + q;
  $('#ytDock').hidden = false;
  ytPaint();
}
function playSongs(songs) {
  let ids = songs.map(s => s.id).filter(Boolean);
  if (!ids.length) return;
  if (ids.length === 1) { playYT(ids[0], null); return; }
  if (ytShuf) ids = shuffled(ids);
  ytCustom = true; ytQueue = ids; ytQi = 0; ytVid = ids[0]; ytListId = null; ytCur = ids[0]; ytPaused = false;
  ytTitle = labelOf(ids[0]);
  const f = $('#ytFrame');
  f.onload = ytOnLoad;
  f.src = 'https://www.youtube-nocookie.com/embed/' + ids[0] + '?autoplay=1&playsinline=1&enablejsapi=1';
  $('#ytDock').hidden = false;
  ytPaint();
}
function ytGo(i) {
  ytQi = i; ytVid = ytCur = ytQueue[i]; ytTitle = labelOf(ytVid); ytPaused = false;
  ytCmd('loadVideoById', [ytVid]);
  ytPaint();
}
function ytNext(auto) {
  if (!ytCur) return;
  if (ytCustom) {
    let i = ytQi + 1;
    if (i >= ytQueue.length) { if (ytLoop || !auto) i = 0; else { ytPaused = true; ytPaint(); return; } }
    ytGo(i);
  } else if (ytListId) ytCmd('nextVideo');
}
function ytPrev() {
  if (!ytCur) return;
  if (ytCustom) ytGo((ytQi - 1 + ytQueue.length) % ytQueue.length);
  else if (ytListId) ytCmd('previousVideo');
  else ytCmd('seekTo', [0, true]);
}
function ytTogglePause() {
  if (!ytCur) return;
  ytCmd(ytPaused ? 'playVideo' : 'pauseVideo');
  ytPaused = !ytPaused; ytPaint();
}
function stopYT() {
  ytCur = null; ytListId = null; ytVid = null; ytCustom = false; ytQueue = []; ytTitle = ''; ytPaused = false;
  $('#ytFrame').src = 'about:blank';
  $('#ytDock').hidden = true;
  if (musicRepaint) musicRepaint();
}
// messages from the hidden player: the name of the song, and whether it is playing
function ytState(st) {
  if (st === 1) ytPaused = false;
  else if (st === 2) ytPaused = true;
  else if (st === 0) {
    if (Date.now() - ytEndedAt < 1500) return;
    ytEndedAt = Date.now();
    if (ytCustom) { ytNext(true); return; }
    ytPaused = true;
  }
  ytPaint();
}
function autoName(id, title) {
  const s = songByVid(id);
  if (s && (!s.label || GENERIC.test(s.label))) { s.label = title; persist(); if (musicRepaint) musicRepaint(); }
}
function ytVideo(v) {
  ytTitle = v.title;
  if (v.video_id) { ytVid = v.video_id; autoName(v.video_id, v.title); }
  ytPaint();
}
window.addEventListener('message', e => {
  const f = $('#ytFrame');
  if (!f || !ytCur || e.source !== f.contentWindow) return;
  let d = e.data;
  if (typeof d === 'string') { try { d = JSON.parse(d); } catch (err) { return; } }
  if (!d || !d.event) return;
  const info = d.info;
  if (d.event === 'onStateChange' && typeof info === 'number') ytState(info);
  if ((d.event === 'infoDelivery' || d.event === 'initialDelivery') && info && typeof info === 'object') {
    if (info.videoData && info.videoData.title) ytVideo(info.videoData);
    if (typeof info.playerState === 'number') ytState(info.playerState);
  }
});
// saving a song gives it its real name (asked from YouTube); it is filled in on first play if that fails
async function fetchTitle(url) {
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 6000);
    const r = await fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent(url), { signal: ctl.signal });
    clearTimeout(t);
    if (!r.ok) return '';
    const j = await r.json();
    return String(j.title || '').trim();
  } catch (e) { return ''; }
}
async function addSong(url) {
  const id = ytId(url), list = ytListOf(url);
  if (!id && !list) return null;
  const key = list || id;
  let s = music.find(m => (m.list || m.id) === key);
  if (s) return s;
  const name = await fetchTitle(list ? 'https://www.youtube.com/playlist?list=' + list : 'https://www.youtube.com/watch?v=' + id);
  s = music.find(m => (m.list || m.id) === key);
  if (s) return s;
  s = { rid: uid(), id: id || null, list: list || null, label: (name || (list ? 'Playlist ' : 'Song ') + (music.length + 1)).slice(0, 200) };
  music.unshift(s);
  persist();
  return s;
}
let journal = [];
function saveJournal() { scheduleSync(); }
function notebookHTML() {
  return `<button class='spine bk nb' id='nbBtn' title='Journal entry' style='--c:#4a3b34;--t:#f1e6d2;width:38px'><span class='sp-t'>Journal entry</span></button>`;
}
function openJournal(editId) {
  const cur = editId ? journal.find(j => j.id === editId) : null;
  const list = [...journal].sort((a, b) => b.date.localeCompare(a.date) || (b.ts || 0) - (a.ts || 0));
  const sh = openSheet(`
    <h2>Journal entry</h2>
    <p class="muted">Write down what today felt like. Entries stay in this browser.</p>
    <label class="field"><span>Date</span><input id="jDate" type="date" value="${cur ? cur.date : todayISO()}"></label>
    <label class="field"><span>Entry</span><textarea id="jText" rows="7" placeholder="Today I…">${esc(cur ? cur.text : '')}</textarea></label>
    <div class="actions">
      ${cur ? '<button class="btn danger" id="jDel">Delete</button>' : ''}
      <span class="sp"></span>
      ${cur ? '<button class="btn" id="jNew">New entry</button>' : ''}
      <button class="btn" data-close>Close</button>
      <button class="btn primary" id="jSave">${cur ? 'Update' : 'Save entry'}</button>
    </div>
    <div class="lbl" style="margin-top:22px">Past entries</div>
    <div>${list.map(j => `<div class="jrow" data-j="${j.id}"><b>${fmtDate(j.date)}</b><span>${esc(trunc(j.text.replace(/\s+/g, ' '), 90))}</span></div>`).join('') || '<span class="muted">Nothing written yet.</span>'}</div>`);
  $('#jSave', sh).onclick = () => {
    const text = $('#jText', sh).value.trim();
    if (!text) { $('#jText', sh).style.borderColor = '#c0392b'; return; }
    const date = $('#jDate', sh).value || todayISO();
    if (cur) { cur.text = text; cur.date = date; } else journal.push({ id: uid(), date, text, ts: Date.now() });
    saveJournal(); openJournal();
  };
  const nw = $('#jNew', sh); if (nw) nw.onclick = () => openJournal();
  const del = $('#jDel', sh);
  if (del) del.onclick = () => {
    if (!del.dataset.armed) { del.dataset.armed = '1'; del.textContent = 'Click again to delete'; return; }
    journal = journal.filter(j => j.id !== cur.id);
    saveJournal(); openJournal();
  };
  $$('[data-j]', sh).forEach(r => { r.onclick = () => openJournal(r.dataset.j); });
}

