// Sign in and saving to Supabase
// ---------- sign in / sign up (set up, not connected to an account service yet) ----------
// Plug a real account service into these three functions. Passwords are never stored in the page.
// ---------- accounts and saving: Supabase ----------
// The project URL and the publishable key are meant to be public. Row level security in the
// database is what keeps each person's data private. Never put a secret key in this file.
// SB (the Supabase address and public key) now lives in js/config.js
let me = null, sess = null, loaded = false;
try { sess = JSON.parse(localStorage.getItem('quiet-hours:sb')); } catch (e) { sess = null; }
if (sess && sess.user) me = { email: sess.user.email, id: sess.user.id };
function saveSess(x) {
  sess = x;
  try { if (x) localStorage.setItem('quiet-hours:sb', JSON.stringify(x)); else localStorage.removeItem('quiet-hours:sb'); } catch (e) {}
  me = x && x.user ? { email: x.user.email, id: x.user.id } : null;
}
const toSess = j => ({ access_token: j.access_token, refresh_token: j.refresh_token, expires_at: j.expires_at || Math.floor(Date.now() / 1000) + (j.expires_in || 3600), user: j.user });

async function sbToken() {
  if (!sess) return null;
  if (sess.expires_at - 60 > Date.now() / 1000) return sess.access_token;
  try {
    const j = await sbFetch('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: sess.refresh_token } }, false);
    saveSess(toSess(j));
    return sess.access_token;
  } catch (e) {
    if (e.status >= 400 && e.status < 500) { saveSess(null); return null; }
    throw e;
  }
}
async function sbFetch(path, opts, auth) {
  opts = opts || {};
  const h = Object.assign({ apikey: SB.key, 'Content-Type': 'application/json' }, opts.headers || {});
  if (auth !== false) {
    const t = await sbToken();
    if (!t) { const er = new Error('Please sign in again.'); er.status = 401; throw er; }
    h.Authorization = 'Bearer ' + t;
  }
  const res = await fetch(SB.url + path, { method: opts.method || 'GET', headers: h, body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined });
  const txt = await res.text();
  let data = null;
  if (txt) { try { data = JSON.parse(txt); } catch (e) { data = txt; } }
  if (!res.ok) {
    const er = new Error((data && (data.msg || data.message || data.error_description || data.error)) || 'Request failed (' + res.status + ')');
    er.status = res.status;
    throw er;
  }
  return data;
}

// small messages at the bottom of the screen
let toastT = null, toastSticky = false;
function toast(t, ms) {
  const e = $('#toast');
  e.textContent = t; e.hidden = false; toastSticky = ms === 0;
  clearTimeout(toastT);
  if (ms !== 0) toastT = setTimeout(() => { e.hidden = true; }, ms || 2600);
}
function clearSyncToast() { if (toastSticky) { $('#toast').hidden = true; toastSticky = false; } }

// rows <-> the shapes the page uses
const toRowItem = it => ({ id: it.id, type: it.type, title: it.title, creator: it.creator || '', status: it.status, stars: it.stars || 0, length: it.len === '' || it.len == null ? null : +it.len, item_date: it.date || todayISO(), notes: it.notes || '', spine: it.spine || null, color: it.color || null, text_color: it.tc || '' });
const fromRowItem = r => ({ id: r.id, type: r.type, title: r.title, creator: r.creator || '', status: r.status, stars: r.stars || 0, len: r.length == null ? '' : r.length, date: r.item_date, notes: r.notes || '', spine: r.spine, color: r.color, tc: r.text_color || '' });
const toRowJournal = j => ({ id: j.id, entry_date: j.date || todayISO(), body: j.text });
const fromRowJournal = r => ({ id: r.id, date: r.entry_date, text: r.body, ts: Date.parse(r.created_at) || 0 });
const toRowPlaylist = p => ({ id: p.id, name: p.name, song_ids: p.songs });
const fromRowPlaylist = r => ({ id: r.id, name: r.name, songs: Array.isArray(r.song_ids) ? r.song_ids : [] });
const toRowMusic = m => ({ id: m.rid, video_id: m.id || null, playlist_id: m.list || null, label: m.label || '' });
const fromRowMusic = r => ({ rid: r.id, id: r.video_id, list: r.playlist_id, label: r.label || '' });
function prefsRow() {
  return { pomodoro_minutes: pomoLen, weather, ambient_volume: +(+ambVol).toFixed(2), music_volume: Math.round(ytVol), music_loop: !!ytLoop, music_shuffle: !!ytShuf, default_book_style: settings.bookStyle, default_film_style: settings.filmStyle };
}

// saving: only what changed is sent
const synced = { items: new Map(), music: new Map(), journal: new Map(), playlists: new Map(), focus: new Map(), prefs: '' };
let playlists = [], playlistsOk = true;
let syncTimer = null, syncing = false, syncAgain = false;
function scheduleSync() {
  if (!sess || !loaded) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(syncRemote, 400);
}
async function syncTable(table, rows, map, encRow) {
  const cur = new Map(rows.map(r => [r.id, JSON.stringify(r)]));
  const changed = rows.filter(r => map.get(r.id) !== cur.get(r.id));
  const gone = [...map.keys()].filter(id => !cur.has(id));
  if (changed.length) {
    const send = encRow && cryptoKey ? await Promise.all(changed.map(encRow)) : changed;
    await sbFetch('/rest/v1/' + table + '?on_conflict=id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: send });
  }
  if (gone.length) await sbFetch('/rest/v1/' + table + '?id=in.(' + gone.join(',') + ')', { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
  changed.forEach(r => map.set(r.id, cur.get(r.id)));
  gone.forEach(id => map.delete(id));
}
async function syncPrefs() {
  if (!sess || !loaded || Date.now() < prefsFailUntil) return;
  const row = prefsRow(), j = JSON.stringify(row);
  if (j === synced.prefs) return;
  await sbFetch('/rest/v1/profiles?user_id=eq.' + sess.user.id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: row });
  synced.prefs = j;
}
async function syncFocusDays() {
  if (!focusOk || !sess) return;
  const rows = Object.keys(focus).map(d => ({ user_id: sess.user.id, day: d, seconds: Math.round(focus[d]) }));
  const changed = rows.filter(r => synced.focus.get(r.day) !== r.seconds);
  if (!changed.length) return;
  await sbFetch('/rest/v1/focus_days?on_conflict=user_id,day', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: changed });
  changed.forEach(r => synced.focus.set(r.day, r.seconds));
}
async function syncRemote(strict) {
  if (!sess || !loaded) return;
  if (syncing) { syncAgain = true; return; }
  syncing = true;
  try {
    music.forEach(m => { if (!m.rid) m.rid = uid(); });
    await syncTable('items', items.map(toRowItem), synced.items, encItem);
    await syncTable('music_links', music.map(toRowMusic), synced.music);
    if (playlistsOk) await syncTable('playlists', playlists.map(toRowPlaylist), synced.playlists);
    await syncTable('journal_entries', journal.map(toRowJournal), synced.journal, encJournal);
    try { await syncPrefs(); } catch (e) { if (e.status === 401) throw e; prefsFailUntil = Date.now() + 60000; }
    await syncFocusDays();
    clearSyncToast();
  } catch (e) {
    if (strict) { syncing = false; throw e; }
    if (e.status === 401) { saveSess(null); wipeData(); paintAuthBtn(); showGate('in', 'Your session ended. Please sign in again.'); }
    else { toast('Not saved yet. Retrying…', 0); setTimeout(scheduleSync, 5000); }
  }
  syncing = false;
  if (syncAgain) { syncAgain = false; scheduleSync(); }
}

async function loadRemote() {
  const uidv = sess.user.id;
  playlistsOk = true; focusOk = true;
  const since = isoOf(new Date(Date.now() - 100 * 86400000));
  let [it, mu, jo, pr, pl, fd] = await Promise.all([
    sbFetch('/rest/v1/items?select=*&order=item_date.desc,created_at.desc'),
    sbFetch('/rest/v1/music_links?select=*&order=created_at.desc'),
    sbFetch('/rest/v1/journal_entries?select=*&order=entry_date.desc,created_at.desc'),
    sbFetch('/rest/v1/profiles?select=*&user_id=eq.' + uidv),
    sbFetch('/rest/v1/playlists?select=*&order=created_at.asc').catch(() => { playlistsOk = false; return []; }),
    sbFetch('/rest/v1/focus_days?select=day,seconds&day=gte.' + since).catch(() => { focusOk = false; return []; })
  ]);
  if (!pr.length) {
    await sbFetch('/rest/v1/profiles', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: { user_id: uidv, email: sess.user.email } });
    pr = await sbFetch('/rest/v1/profiles?select=*&user_id=eq.' + uidv);
  }
  encOn = !!(pr[0] && pr[0].enc_salt);
  if (encOn && !cryptoKey) {
    const r = await promptUnlock(pr[0]);
    if (r.reset) {
      it.forEach(x => { if (isEnc(x.notes)) x.notes = ''; });
      jo = jo.filter(x => !isEnc(x.body));
      encOn = false;
    }
  }
  if (cryptoKey) {
    for (const x of it) if (isEnc(x.notes)) { try { x.notes = await decText(x.notes); } catch (e) {} }
    for (const x of jo) if (isEnc(x.body)) { try { x.body = await decText(x.body); } catch (e) {} }
  }
  items = it.map(fromRowItem); music = mu.map(fromRowMusic); journal = jo.map(fromRowJournal);
  synced.items = new Map(items.map(x => { const r = toRowItem(x); return [r.id, JSON.stringify(r)]; }));
  synced.music = new Map(music.map(x => { const r = toRowMusic(x); return [r.id, JSON.stringify(r)]; }));
  synced.journal = new Map(journal.map(x => { const r = toRowJournal(x); return [r.id, JSON.stringify(r)]; }));
  const keep = focusOk ? {} : focus; // if the table is missing, keep what was counted this session
  focus = keep;
  fd.forEach(r => { focus[r.day] = Math.max(focus[r.day] || 0, r.seconds); });
  synced.focus = new Map(fd.map(r => [r.day, r.seconds]));
  playlists = pl.map(fromRowPlaylist);
  synced.playlists = new Map(playlists.map(x => { const r = toRowPlaylist(x); return [r.id, JSON.stringify(r)]; }));
  const p = pr[0];
  if (p) {
    pomoLen = p.pomodoro_minutes; pomo = { left: pomoLen * 60, endAt: null }; pomoRender();
    ambVol = +p.ambient_volume; if (master) master.gain.value = ambVol;
    ytVol = p.music_volume; ytLoop = !!p.music_loop; ytShuf = !!p.music_shuffle;
    settings.bookStyle = p.default_book_style; settings.filmStyle = p.default_film_style;
    firstUse = p.first_use_date;
    applyWeather(p.weather, false);
    synced.prefs = JSON.stringify(prefsRow());
  }
  loaded = true;
  render(); renderLibraryIfOpen();
}
function wipeData() {
  loaded = false; clearTimeout(syncTimer); cryptoKey = null; encOn = false;
  items = []; music = []; journal = []; playlists = []; focus = {}; synced.focus = new Map();
  synced.items = new Map(); synced.music = new Map(); synced.journal = new Map(); synced.playlists = new Map(); synced.prefs = '';
  try { stopYT(); } catch (e) {}
  closeSheet(); $('#library').hidden = true;
  try { rdReset(); } catch (e) {}
  render();
}

