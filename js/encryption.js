// Encrypting notes and journal
// ---------- encryption of notes and journal (done in the browser; the server only sees scrambled text) ----------
const ENC = { prefix: 'enc1:', iter: 600000 };
let cryptoKey = null, encOn = false;
function b64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s); }
function unb64(s) { const r = atob(s), u = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) u[i] = r.charCodeAt(i); return u; }
async function deriveKey(pass, saltB64) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(pass).normalize('NFKC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: unb64(saltB64), iterations: ENC.iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function encText(t) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, cryptoKey, new TextEncoder().encode(t)));
  const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12);
  return ENC.prefix + b64(out);
}
async function decText(s) {
  const raw = unb64(s.slice(ENC.prefix.length));
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.slice(0, 12) }, cryptoKey, raw.slice(12));
  return new TextDecoder().decode(pt);
}
const encItem = async r => ({ ...r, notes: r.notes ? await encText(r.notes) : '' });
const encJournal = async r => ({ ...r, body: r.body ? await encText(r.body) : r.body });
const isEnc = v => typeof v === 'string' && v.startsWith(ENC.prefix);

function promptUnlock(p) {
  return new Promise((resolve, reject) => {
    const g = gateCard(`<p class="muted" style="margin:0 0 16px">Your notes and journal are encrypted. Enter your passphrase to unlock them.</p>
      <label class="field"><span>Passphrase</span><input id="gPass" type="password" autocomplete="off"></label>
      <div id="gMsg" role="status"></div>
      <div class="actions"><button class="btn" id="gOut">Sign out</button><span class="sp"></span><button class="btn primary" id="gGo">Unlock</button></div>
      <button class="gskip" id="gLost" type="button" style="margin-top:16px">Forgot the passphrase?</button>`);
    const msg = t => { $('#gMsg', g).textContent = t; };
    const go = async () => {
      const pass = $('#gPass', g).value;
      if (!pass) return msg('Enter your passphrase.');
      const btn = $('#gGo', g); btn.disabled = true; msg('');
      try {
        cryptoKey = await deriveKey(pass, p.enc_salt);
        await decText(p.enc_check);
        resolve({ key: true });
        return;
      } catch (e) { cryptoKey = null; msg('That passphrase is not right.'); }
      btn.disabled = false;
    };
    $('#gGo', g).onclick = go;
    $('#gPass', g).onkeydown = e => { if (e.key === 'Enter') go(); };
    $('#gOut', g).onclick = () => { saveSess(null); wipeData(); paintAuthBtn(); showGate('in'); reject(new Error('Signed out.')); };
    const lost = $('#gLost', g);
    lost.onclick = async () => {
      if (!lost.dataset.armed) { lost.dataset.armed = '1'; lost.textContent = 'This permanently deletes your encrypted notes and journal. Click again to confirm.'; return; }
      lost.disabled = true;
      try {
        await sbFetch('/rest/v1/items?notes=like.' + encodeURIComponent(ENC.prefix + '*'), { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: { notes: '' } });
        await sbFetch('/rest/v1/journal_entries?body=like.' + encodeURIComponent(ENC.prefix + '*'), { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
        await sbFetch('/rest/v1/profiles?user_id=eq.' + sess.user.id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: { enc_salt: null, enc_check: null } });
        resolve({ reset: true });
      } catch (e) { lost.disabled = false; msg(e.message || 'Could not reset.'); }
    };
    setTimeout(() => $('#gPass', g).focus(), 50);
  });
}
async function setPassphrase(pass) {
  const salt = b64(crypto.getRandomValues(new Uint8Array(16)));
  const oldKey = cryptoKey;
  cryptoKey = await deriveKey(pass, salt);
  try {
    const check = await encText('quiet-hours-check');
    await sbFetch('/rest/v1/profiles?user_id=eq.' + sess.user.id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: { enc_salt: salt, enc_check: check } });
  } catch (e) {
    cryptoKey = oldKey;
    if (/enc_check|enc_salt|schema cache/.test(e.message || '')) throw new Error('Encryption is not set up in the database yet. In Supabase, run quiet-hours-supabase-encryption.sql in the SQL Editor, then reload this page and try again.');
    throw e;
  }
  encOn = true;
  synced.items = new Map(); synced.journal = new Map(); // send everything again, now scrambled
  await syncNow();
}
async function turnOffEncryption() {
  cryptoKey = null;
  synced.items = new Map(); synced.journal = new Map(); // send everything again as plain text first
  await syncNow();
  await sbFetch('/rest/v1/profiles?user_id=eq.' + sess.user.id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: { enc_salt: null, enc_check: null } });
  encOn = false;
}
async function syncNow() {
  clearTimeout(syncTimer);
  for (let i = 0; i < 20 && syncing; i++) await new Promise(r => setTimeout(r, 150));
  await syncRemote(true);
}
function openEncSetup() {
  const sh = openSheet(`<h2>${encOn ? 'Change passphrase' : 'Encrypt notes and journal'}</h2>
    <p class="muted">Your notes and journal entries are locked with a passphrase in this browser before they are saved. Nobody else can read them, including the admin and Supabase. Titles, authors, dates and ratings stay readable.</p>
    <div class="notice">If you forget the passphrase, those texts cannot be recovered. Write it down somewhere safe.</div>
    <label class="field"><span>Passphrase (10 characters or more)</span><input id="eP1" type="password" autocomplete="new-password"></label>
    <label class="field"><span>Repeat passphrase</span><input id="eP2" type="password" autocomplete="new-password"></label>
    <label class="cust" style="display:flex"><input type="checkbox" id="eOk" style="width:auto;height:auto"> I understand</label>
    <div id="eMsg" role="status" style="color:#b3261e;min-height:18px;margin-top:6px"></div>
    <div class="actions"><span class="sp"></span><button class="btn" data-close>Cancel</button><button class="btn primary" id="eGo">${encOn ? 'Change' : 'Encrypt'}</button></div>`);
  const m = t => { $('#eMsg', sh).textContent = t; };
  $('#eGo', sh).onclick = async () => {
    const a = $('#eP1', sh).value, b = $('#eP2', sh).value;
    if (a.length < 10) return m('Use at least 10 characters.');
    if (a !== b) return m('The two passphrases do not match.');
    if (!$('#eOk', sh).checked) return m('Please tick "I understand".');
    $('#eGo', sh).disabled = true; m('');
    toast('Encrypting. Keep this page open.', 0);
    try { await setPassphrase(a); closeSheet(); toast('Done. Your notes and journal are encrypted.'); }
    catch (e) { clearSyncToast(); $('#eGo', sh).disabled = false; m(e.message || 'Could not turn on encryption.'); }
  };
}
function openEncOff() {
  const sh = openSheet(`<h2>Turn off encryption</h2>
    <p class="muted">Your notes and journal will be saved as plain text in your account again.</p>
    <div id="eMsg" role="status" style="color:#b3261e;min-height:18px"></div>
    <div class="actions"><span class="sp"></span><button class="btn" data-close>Cancel</button><button class="btn primary" id="eGo">Turn off</button></div>`);
  $('#eGo', sh).onclick = async () => {
    $('#eGo', sh).disabled = true; toast('Working. Keep this page open.', 0);
    try { await turnOffEncryption(); closeSheet(); toast('Encryption is off.'); }
    catch (e) { clearSyncToast(); $('#eGo', sh).disabled = false; $('#eMsg', sh).textContent = e.message || 'Could not turn it off.'; }
  };
}

const ACCOUNT = {
  connected: true,
  signUpEnabled: false, // invitation only: also turned off in the Supabase project itself
  async signIn(email, password) {
    const j = await sbFetch('/auth/v1/token?grant_type=password', { method: 'POST', body: { email, password } }, false);
    saveSess(toSess(j));
    try { await loadRemote(); } catch (e) { saveSess(null); throw e; }
    return { email: sess.user.email };
  },
  async signUp() { throw new Error('Sign-up is closed. Accounts are created by an admin invitation.'); },
  async signOut() {
    try { if (sess) await sbFetch('/auth/v1/logout', { method: 'POST' }); } catch (e) {}
    saveSess(null); wipeData();
  }
};

// links from the invitation and password reset emails arrive with the session in the address
async function handleAuthHash() {
  const h = location.hash.replace(/^#/, '');
  if (!h || (h.indexOf('access_token=') < 0 && h.indexOf('error=') < 0)) return {};
  const p = new URLSearchParams(h);
  history.replaceState(null, '', location.pathname + location.search);
  if (p.get('error')) return { error: (p.get('error_description') || 'That link did not work.').replace(/\+/g, ' ') + ' Ask your admin for a new invitation, or use Forgot password.' };
  const at = p.get('access_token');
  const res = await fetch(SB.url + '/auth/v1/user', { headers: { apikey: SB.key, Authorization: 'Bearer ' + at } });
  if (!res.ok) return { error: 'That link has expired. Ask your admin for a new invitation, or use Forgot password.' };
  const user = await res.json();
  saveSess({ access_token: at, refresh_token: p.get('refresh_token'), expires_at: +p.get('expires_at') || Math.floor(Date.now() / 1000) + 3600, user });
  return { type: p.get('type') };
}

function gateCard(inner) {
  const g = $('#gate');
  g.hidden = false;
  g.innerHTML = '<div class="card"><div class="gbrand">Quiet Hours</div>' + inner + '</div>';
  return g;
}
function showSetPassword() {
  const g = gateCard(`<p class="muted" style="margin:0 0 16px">Choose a password for ${esc((sess && sess.user && sess.user.email) || 'your account')}.</p>
    <label class="field"><span>New password</span><input id="gPass" type="password" autocomplete="new-password"></label>
    <label class="field"><span>Repeat password</span><input id="gPass2" type="password" autocomplete="new-password"></label>
    <div id="gMsg" role="status"></div>
    <div class="actions"><span class="sp"></span><button class="btn primary" id="gGo">Save password</button></div>`);
  const msg = t => { $('#gMsg', g).textContent = t; };
  const go = async () => {
    const a = $('#gPass', g).value, b = $('#gPass2', g).value;
    if (a.length < 8) return msg('Use at least 8 characters.');
    if (a !== b) return msg('The two passwords do not match.');
    const btn = $('#gGo', g); btn.disabled = true; msg('');
    try { await sbFetch('/auth/v1/user', { method: 'PUT', body: { password: a } }); await loadRemote(); paintAuthBtn(); showGate(); return; }
    catch (err) { msg(err.message || 'Could not save the password.'); }
    btn.disabled = false;
  };
  $('#gGo', g).onclick = go;
  $('#gPass2', g).onkeydown = e => { if (e.key === 'Enter') go(); };
  setTimeout(() => $('#gPass', g).focus(), 50);
}
function showForgot() {
  const g = gateCard(`<p class="muted" style="margin:0 0 16px">Enter your email and we will send a link to set a new password.</p>
    <label class="field"><span>Email</span><input id="gEmail" type="email" autocomplete="email"></label>
    <div id="gMsg" role="status"></div>
    <div class="actions"><span class="sp"></span><button class="btn" id="gBack">Back</button><button class="btn primary" id="gGo">Send link</button></div>`);
  const m = $('#gMsg', g);
  $('#gBack', g).onclick = () => showGate('in');
  const go = async () => {
    const email = $('#gEmail', g).value.trim();
    m.classList.remove('ok');
    if (!email) { m.textContent = 'Enter your email.'; return; }
    const btn = $('#gGo', g); btn.disabled = true; m.textContent = '';
    try {
      await sbFetch('/auth/v1/recover?redirect_to=' + encodeURIComponent(location.origin + location.pathname), { method: 'POST', body: { email } }, false);
      m.classList.add('ok'); m.textContent = 'If that email has an account, a link is on its way.';
    } catch (err) { m.textContent = err.message || 'Could not send the link.'; }
    btn.disabled = false;
  };
  $('#gGo', g).onclick = go;
  $('#gEmail', g).onkeydown = e => { if (e.key === 'Enter') go(); };
  setTimeout(() => $('#gEmail', g).focus(), 50);
}
function showLoadError(text) {
  const g = gateCard(`<p class="muted" style="margin:0 0 16px">Your shelves could not be loaded. Check your connection and try again.</p>
    <div id="gMsg" role="status">${esc(text || '')}</div>
    <div class="actions"><span class="sp"></span><button class="btn" id="gOut">Sign out</button><button class="btn primary" id="gGo">Try again</button></div>`);
  $('#gGo', g).onclick = () => { gateCard('<p class="muted">Opening…</p>'); boot(); };
  $('#gOut', g).onclick = () => { saveSess(null); wipeData(); paintAuthBtn(); showGate('in'); };
}
async function boot() {
  let info = {};
  try { info = await handleAuthHash(); } catch (e) { info = { error: 'Could not open that link.' }; }
  if (sess) {
    try {
      await sbToken();
      if (sess) {
        if (info.type === 'invite' || info.type === 'recovery') { paintAuthBtn(); showSetPassword(); return; }
        await loadRemote();
      }
    } catch (e) {
      if (sess) { showLoadError(e.message); return; }
    }
  }
  paintAuthBtn();
  showGate('in', info.error);
}

// bring in a backup file made with Export backup (from the preview page or from here)
function importBackup() {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = 'application/json,.json';
  inp.onchange = async () => {
    const f = inp.files && inp.files[0]; if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      const day = x => /^\d{4}-\d{2}-\d{2}$/.test(x || '') ? x : todayISO();
      const add = (d.items || []).filter(i => i && i.title && (i.type === 'book' || i.type === 'film')).map(i => ({
        id: uid(), type: i.type, title: String(i.title).slice(0, 300), creator: String(i.creator || '').slice(0, 200),
        status: i.status === 'done' ? 'done' : 'now', stars: Math.max(0, Math.min(5, +i.stars || 0)),
        len: i.len === '' || i.len == null || isNaN(+i.len) ? '' : +i.len, date: day(i.date), notes: String(i.notes || ''),
        spine: i.spine || null, color: i.color || PAL[i.type][0], tc: i.tc || ''
      }));
      const jadd = (d.journal || []).filter(j => j && j.text).map(j => ({ id: uid(), date: day(j.date), text: String(j.text), ts: j.ts || Date.now() }));
      items = items.concat(add); journal = journal.concat(jadd);
      const ridMap = {};
      (d.music || []).forEach(m => {
        const key = m && (m.list || m.id);
        if (!key) return;
        let ex = music.find(x => (x.list || x.id) === key);
        if (!ex) { ex = { rid: uid(), id: m.id || null, list: m.list || null, label: m.label || '' }; music.push(ex); }
        if (m.rid) ridMap[m.rid] = ex.rid;
      });
      music = music.slice(0, 300);
      Object.entries(d.focus || {}).forEach(([k, v]) => { if (/^\d{4}-\d{2}-\d{2}$/.test(k) && +v > 0) focus[k] = Math.max(focus[k] || 0, +v); });
      (d.playlists || []).forEach(pl => {
        if (!pl || !pl.name) return;
        playlists.push({ id: uid(), name: String(pl.name).slice(0, 80), songs: (pl.songs || []).map(r => ridMap[r]).filter(Boolean) });
      });
      persist(); render(); renderLibraryIfOpen();
      toast('Imported ' + add.length + ' items and ' + jadd.length + ' journal entries.');
    } catch (e) { toast('That file could not be read.'); }
  };
  inp.click();
}

function paintAuthBtn() { const b = $('#authBtn'); b.textContent = me && me.email ? me.email : 'Sign in'; b.title = me ? 'Account' : 'Sign in'; }
function openAuth(mode) {
  if (me && me.email) {
    const s = openSheet(`<h2>Account</h2><p class="muted">Signed in as ${esc(me.email)}.</p><div class="actions"><span class="sp"></span><button class="btn" data-close>Close</button><button class="btn primary" id="aOut">Sign out</button></div>`);
    $('#aOut', s).onclick = async () => { try { await ACCOUNT.signOut(); } catch (e) {} me = null; try { localStorage.removeItem('quiet-hours:me'); } catch (e) {} gateSkipped = false; try { sessionStorage.removeItem('quiet-hours:skip'); } catch (e) {} paintAuthBtn(); closeSheet(); showGate('in'); };
    return;
  }
  const up = mode === 'up';
  const dis = up && !ACCOUNT.signUpEnabled ? ' disabled' : '';
  const sh = openSheet(`
    <h2>${up ? 'Create an account' : 'Welcome back'}</h2>
    <div class="seg" id="aSeg"><button data-v="in" class="${up ? '' : 'on'}">Sign in</button><button data-v="up" class="${up ? 'on' : ''}">Sign up</button></div>
    ${up ? '<div class="notice">Sign-up is closed for now. Accounts are created by an admin invitation.</div>' : '<p class="muted" style="margin-top:12px">Use the email your admin invited.</p>'}
    ${up ? `<label class="field"><span>Name</span><input id="aName" autocomplete="name"${dis}></label>` : ''}
    <label class="field"><span>Email</span><input id="aEmail" type="email" autocomplete="email"${dis}></label>
    <label class="field"><span>Password</span><input id="aPass" type="password" autocomplete="${up ? 'new-password' : 'current-password'}"${dis}></label>
    <div id="aMsg" role="status"></div>
    <div class="actions"><span class="sp"></span><button class="btn" data-close>Cancel</button><button class="btn primary" id="aGo"${dis}>${up ? 'Create account' : 'Sign in'}</button></div>`);
  $('#aSeg', sh).onclick = e => { const b = e.target.closest('button'); if (b && (b.dataset.v === 'up') !== up) openAuth(b.dataset.v); };
  const msg = t => { $('#aMsg', sh).textContent = t; };
  const go = async () => {
    const email = $('#aEmail', sh).value.trim(), pw = $('#aPass', sh).value;
    if (!email || !pw) return msg('Enter your email and password.');
    const btn = $('#aGo', sh); btn.disabled = true; msg('');
    try {
      if (up) await ACCOUNT.signUp(email, pw, ($('#aName', sh) || {}).value);
      else {
        const u = await ACCOUNT.signIn(email, pw);
        me = { email: (u && u.email) || email };
        try { localStorage.setItem('quiet-hours:me', JSON.stringify(me)); } catch (e) {}
        paintAuthBtn(); closeSheet(); return;
      }
    } catch (err) { msg(err.message || 'Something went wrong.'); }
    btn.disabled = false;
  };
  if (!dis) { $('#aGo', sh).onclick = go; $('#aPass', sh).onkeydown = e => { if (e.key === 'Enter') go(); }; }
}

// the full-screen gate: shown first until someone is signed in
let gateSkipped = false;
try { gateSkipped = sessionStorage.getItem('quiet-hours:skip') === '1'; } catch (e) {}
function showGate(mode, note) {
  const g = $('#gate');
  if ((me && me.email) || (!ACCOUNT.connected && gateSkipped)) { g.hidden = true; g.innerHTML = ''; return; }
  const up = mode === 'up', dis = up && !ACCOUNT.signUpEnabled ? ' disabled' : '';
  g.hidden = false;
  g.innerHTML = `<div class="card">
    <div class="gbrand">Quiet Hours</div>
    <p class="muted" style="margin:0 0 16px">${up ? 'Create an account' : 'Sign in to open your shelves.'}</p>
    <div class="seg" id="gSeg"><button data-v="in" class="${up ? '' : 'on'}">Sign in</button><button data-v="up" class="${up ? 'on' : ''}">Sign up</button></div>
    ${up ? '<div class="notice">Sign-up is closed for now. Accounts are created by an admin invitation.</div>' : '<p class="muted" style="margin-top:12px">Use the email your admin invited.</p>'}
    ${up ? '<label class="field"><span>Name</span><input id="gName" autocomplete="name"' + dis + '></label>' : ''}
    <label class="field"><span>Email</span><input id="gEmail" type="email" autocomplete="email"${dis}></label>
    <label class="field"><span>Password</span><input id="gPass" type="password" autocomplete="${up ? 'new-password' : 'current-password'}"${dis}></label>
    <div id="gMsg" role="status"></div>
    ${up ? '' : '<button class="gskip" id="gForgot" type="button" style="margin:6px 0 0;text-align:left">Forgot password?</button>'}
    <div class="actions"><span class="sp"></span><button class="btn primary" id="gGo"${dis}>${up ? 'Create account' : 'Sign in'}</button></div>
    ${ACCOUNT.connected ? '' : '<button class="gskip" id="gSkip">Skip for now (design preview only)</button>'}
  </div>`;
  $('#gSeg', g).onclick = e => { const b = e.target.closest('button'); if (b && (b.dataset.v === 'up') !== up) showGate(b.dataset.v); };
  const fg = $('#gForgot', g); if (fg) fg.onclick = showForgot;
  const sk = $('#gSkip', g);
  if (sk) sk.onclick = () => { gateSkipped = true; try { sessionStorage.setItem('quiet-hours:skip', '1'); } catch (e) {} showGate(); };
  const msg = t => { $('#gMsg', g).textContent = t; };
  if (note) msg(note);
  const go = async () => {
    const email = $('#gEmail', g).value.trim(), pw = $('#gPass', g).value;
    if (!email || !pw) return msg('Enter your email and password.');
    const btn = $('#gGo', g); btn.disabled = true; msg('');
    try {
      if (up) await ACCOUNT.signUp(email, pw, ($('#gName', g) || {}).value);
      else {
        const u = await ACCOUNT.signIn(email, pw);
        me = { email: (u && u.email) || email };
        try { localStorage.setItem('quiet-hours:me', JSON.stringify(me)); } catch (e) {}
        paintAuthBtn(); showGate(); return;
      }
    } catch (err) { msg(err.message || 'Something went wrong.'); }
    btn.disabled = false;
  };
  if (!dis) { $('#gGo', g).onclick = go; $('#gPass', g).onkeydown = e => { if (e.key === 'Enter') go(); }; }
  setTimeout(() => { const f = $('#gEmail', g); if (f && !up) f.focus(); }, 50);
}

