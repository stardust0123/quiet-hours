// Music (YouTube audio, songs, playlists, sounds)
// ---------- music ----------
function ytId(u) {
  const m = String(u).match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/);
  return m ? m[1] : null;
}
function playerHTML(id) {
  return `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen style="width:100%;aspect-ratio:16/9;border:0;border-radius:12px;background:#000;margin-top:12px"></iframe>`;
}
let musicTab = 'songs', musicRepaint = null;
function openMusic(tab) {
  if (typeof tab === 'string') musicTab = tab;
  const sh = openSheet(`
    <h2>Music</h2>
    <div id="mNow"></div>
    <div class="seg" id="mTabs"><button data-t="songs">Songs</button><button data-t="lists">Playlists</button><button data-t="sound">Sounds</button></div>
    <div id="mBody" style="margin-top:14px"></div>
    <div class="actions"><span class="sp"></span><button class="btn" data-close>Close</button></div>`);
  let renaming = null, editing = null, hint = '';
  const picked = new Set();
  const songOf = rid => music.find(m => m.rid === rid);
  const isCur = m => ytCur && (m.list ? m.list === ytListId : m.id === ytVid);
  const hintEl = () => $('#mHint', sh);
  const setHint = t => { hint = t; const h = hintEl(); if (h) h.textContent = t; };

  function paintNow() {
    const multi = !!ytListId || (ytCustom && ytQueue.length > 1);
    $('#mNow', sh).innerHTML = ytCur ? `<div class="np"><b id="npTitle">${esc(ytTitle || 'Playing')}</b>
      <div class="chips" style="margin-top:8px">${multi ? '<button class="chip" id="npPrev">◀◀ Previous</button>' : ''}<button class="chip" id="npPP">${ytPaused ? '▶ Continue' : '❚❚ Pause'}</button>${multi ? '<button class="chip" id="npNext">Next ▶▶</button>' : ''}<button class="chip" id="npStop">Stop</button></div></div>` : '';
    const g = id => $('#' + id, sh);
    if (g('npPP')) g('npPP').onclick = ytTogglePause;
    if (g('npPrev')) g('npPrev').onclick = ytPrev;
    if (g('npNext')) g('npNext').onclick = () => ytNext(false);
    if (g('npStop')) g('npStop').onclick = () => { stopYT(); paint(); };
  }

  function songRow(m) {
    const canPick = m.id && !m.list;
    return `<div class="song ${isCur(m) ? 'cur' : ''}" data-r="${m.rid}">
      ${canPick ? `<input type="checkbox" data-sel title="Pick for a playlist" ${picked.has(m.rid) ? 'checked' : ''}>` : ''}
      ${renaming === m.rid ? `<input class="rn" id="rnIn" value="${esc(m.label)}" style="flex:1;min-width:0">` : `<button class="sn" data-play title="Play">${m.list ? '☰ ' : '♪ '}${esc(m.label || 'Untitled')}</button>`}
      <button class="ib" data-ren title="Rename">✎</button><button class="ib" data-del title="Remove">✕</button></div>`;
  }

  function paintSongs() {
    $('#mBody', sh).innerHTML = `
      <div class="tools" style="margin:0"><input id="mUrl" placeholder="Paste a YouTube video or playlist link" style="flex:1;min-width:0"><button class="btn" id="mAdd">Add</button><button class="btn primary" id="mPlay">Play</button></div>
      <div class="muted" id="mHint" style="min-height:18px;margin-top:6px">${esc(hint)}</div>
      <div class="chips" id="mMode" style="margin-top:8px"><button class="chip" data-m="loop">Loop</button><button class="chip" data-m="shuf">Shuffle</button></div>
      <label class="cust" style="display:flex;margin:10px 0 0">Music volume <input type="range" id="musVol" min="0" max="100" step="5" style="width:160px;height:auto"></label>
      <div class="lbl" style="margin-top:16px">Your songs${music.length ? ' (' + music.length + ')' : ''}</div>
      <div id="mSongs">${music.map(songRow).join('') || '<span class="muted">No songs yet. Paste a link and press Add. Songs are saved with their names.</span>'}</div>
      ${picked.size ? `<div class="tools" style="margin:12px 0 0"><input id="plName" placeholder="Playlist name" style="flex:1;min-width:0"><button class="btn primary" id="plMake">Make a playlist from ${picked.size} ticked</button></div>` : (playlistsOk ? '<p class="muted" style="margin-top:10px">Tick songs to put them in a playlist.</p>' : '')}`;
    const vol = $('#musVol', sh); vol.value = ytVol; vol.oninput = () => setMusicVol(+vol.value);
    const modeUI = () => $$('#mMode [data-m]', sh).forEach(b => b.classList.toggle('on', b.dataset.m === 'loop' ? ytLoop : ytShuf));
    modeUI();
    $('#mMode', sh).onclick = e => {
      const b = e.target.closest('[data-m]'); if (!b) return;
      if (b.dataset.m === 'loop') ytLoop = !ytLoop; else ytShuf = !ytShuf;
      try { localStorage.setItem('quiet-hours:mloop', ytLoop ? '1' : '0'); localStorage.setItem('quiet-hours:mshuf', ytShuf ? '1' : '0'); } catch (err) {}
      if (ytCur && !ytListId && !ytCustom && b.dataset.m === 'loop') playYT(ytVid, null); else ytApplyMode();
      modeUI();
    };
    const doAdd = async play => {
      const url = $('#mUrl', sh).value.trim();
      if (!ytId(url) && !ytListOf(url)) { $('#mUrl', sh).style.borderColor = '#c0392b'; return setHint('That does not look like a YouTube link.'); }
      $('#mAdd', sh).disabled = true; $('#mPlay', sh).disabled = true; setHint('Adding…');
      const s = await addSong(url);
      if (!$('#mBody')) return;
      if (play && s) playYT(s.id, s.list);
      hint = s ? (play ? '' : 'Added: ' + s.label) : '';
      paint();
    };
    $('#mAdd', sh).onclick = () => doAdd(false);
    $('#mPlay', sh).onclick = () => doAdd(true);
    $('#mUrl', sh).onkeydown = e => { if (e.key === 'Enter') doAdd(true); };
    const mk = $('#plMake', sh);
    if (mk) mk.onclick = () => {
      const rids = [...picked].filter(r => songOf(r));
      const nm = ($('#plName', sh).value || '').trim() || 'Playlist ' + (playlists.length + 1);
      playlists.push({ id: uid(), name: nm.slice(0, 80), songs: rids });
      picked.clear(); persist(); musicTab = 'lists'; hint = ''; paint();
    };
  }

  function paintLists() {
    if (!playlistsOk) { $('#mBody', sh).innerHTML = '<div class="notice">Playlists need one more database step. Run quiet-hours-supabase-playlists.sql in Supabase, then reload this page.</div>'; return; }
    const rows = playlists.map(p => {
      const sg = p.songs.map(songOf).filter(Boolean);
      let h = `<div class="song" data-p="${p.id}"><button class="sn" data-pplay title="Play">▶ ${esc(p.name)} <span class="muted">· ${sg.length} song${sg.length === 1 ? '' : 's'}</span></button><button class="ib" data-pedit title="Edit">✎</button><button class="ib" data-pdel title="Delete">✕</button></div>`;
      if (editing === p.id) {
        const free = music.filter(m => m.id && !m.list && !p.songs.includes(m.rid));
        h += `<div class="np" data-p="${p.id}" style="margin-top:6px">
          <div class="tools" style="margin:0"><input id="pnIn" value="${esc(p.name)}" style="flex:1;min-width:0"><button class="btn" id="pnSave">Rename</button></div>
          ${sg.map((m, i) => `<div class="song" data-sr="${m.rid}"><span class="sn" style="cursor:default">${i + 1}. ${esc(m.label)}</span><button class="ib" data-up title="Move up">↑</button><button class="ib" data-dn title="Move down">↓</button><button class="ib" data-rm title="Remove from playlist">✕</button></div>`).join('') || '<p class="muted">No songs yet.</p>'}
          ${free.length ? `<div class="tools" style="margin:10px 0 0"><select id="paSel" style="flex:1;min-width:0;padding:8px;border-radius:10px;border:1px solid var(--line)">${free.map(m => `<option value="${m.rid}">${esc(m.label)}</option>`).join('')}</select><button class="btn" id="paAdd">Add song</button></div>` : '<p class="muted">Every saved song is in this playlist.</p>'}
        </div>`;
      }
      return h;
    }).join('');
    $('#mBody', sh).innerHTML = `<div class="tools" style="margin:0"><input id="plName" placeholder="New playlist name" style="flex:1;min-width:0"><button class="btn" id="plNew">Create</button></div>
      <div class="chips" id="mMode" style="margin-top:10px"><button class="chip" data-m="loop">Loop</button><button class="chip" data-m="shuf">Shuffle</button></div>
      <div style="margin-top:10px">${rows || '<span class="muted">No playlists yet. Create one here, or tick songs in the Songs tab.</span>'}</div>`;
    const modeUI = () => $$('#mMode [data-m]', sh).forEach(b => b.classList.toggle('on', b.dataset.m === 'loop' ? ytLoop : ytShuf));
    modeUI();
    $('#mMode', sh).onclick = e => {
      const b = e.target.closest('[data-m]'); if (!b) return;
      if (b.dataset.m === 'loop') ytLoop = !ytLoop; else ytShuf = !ytShuf;
      try { localStorage.setItem('quiet-hours:mloop', ytLoop ? '1' : '0'); localStorage.setItem('quiet-hours:mshuf', ytShuf ? '1' : '0'); } catch (err) {}
      ytApplyMode(); modeUI();
    };
    $('#plNew', sh).onclick = () => {
      const nm = ($('#plName', sh).value || '').trim() || 'Playlist ' + (playlists.length + 1);
      const p = { id: uid(), name: nm.slice(0, 80), songs: [] };
      playlists.push(p); editing = p.id; persist(); paint();
    };
  }

  function paintSound() {
    $('#mBody', sh).innerHTML = `
      <div class="lbl">Weather outside</div>
      <div class="seg" id="wxSeg"><button data-w="clear">Clear</button><button data-w="light">Light rain</button><button data-w="storm">Storm</button></div>
      <div class="lbl" style="margin-top:16px">Ambient sound samples</div>
      <div class="chips" id="ambChips">${AMBIENT.map(([k, n]) => `<button class="chip" data-a="${k}">${n}</button>`).join('')}</div>
      <label class="cust" style="display:flex;margin:10px 0 0">Rain and ambient volume <input type="range" id="ambVol" min="0" max="1" step="0.05" style="width:160px;height:auto"></label>`;
    const syncUI = () => {
      $$('#wxSeg button', sh).forEach(b => b.classList.toggle('on', b.dataset.w === weather));
      $$('#ambChips [data-a]', sh).forEach(b => b.classList.toggle('on', b.dataset.a === ambId));
    };
    $('#wxSeg', sh).onclick = e => { const b = e.target.closest('[data-w]'); if (!b) return; applyWeather(b.dataset.w, true); syncUI(); };
    $('#ambChips', sh).onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; setAmbient(b.dataset.a); syncUI(); };
    const vol = $('#ambVol', sh); vol.value = ambVol; vol.oninput = () => setVolume(+vol.value);
    syncUI();
  }

  const paintBody = () => ({ songs: paintSongs, lists: paintLists, sound: paintSound })[musicTab]();
  function paint() {
    $$('#mTabs button', sh).forEach(b => b.classList.toggle('on', b.dataset.t === musicTab));
    paintNow(); paintBody();
  }
  musicRepaint = () => {
    if (!$('#mBody') || (document.activeElement && document.activeElement.tagName === 'INPUT')) return;
    paintNow(); paintBody();
  };

  $('#mTabs', sh).onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; musicTab = b.dataset.t; paint(); };

  // clicks inside the body: songs and playlists
  const body = $('#mBody', sh);
  body.onclick = e => {
    const t = e.target;
    const row = t.closest('[data-r]');
    if (row) {
      const m = songOf(row.dataset.r); if (!m) return;
      if (t.closest('[data-play]')) { playYT(m.id, m.list); paint(); return; }
      if (t.closest('[data-ren]')) { renaming = m.rid; paint(); const i = $('#rnIn', sh); if (i) { i.focus(); i.select(); } return; }
      if (t.closest('[data-del]')) {
        const b = t.closest('[data-del]');
        if (!b.dataset.armed) { b.dataset.armed = '1'; b.textContent = 'Remove?'; b.style.width = 'auto'; b.style.padding = '0 8px'; return; }
        music = music.filter(x => x.rid !== m.rid);
        playlists.forEach(p => { p.songs = p.songs.filter(r => r !== m.rid); });
        picked.delete(m.rid);
        persist(); paint(); return;
      }
    }
    const pr = t.closest('[data-p]');
    if (pr && !pr.dataset.sr) {
      const p = playlists.find(x => x.id === pr.dataset.p); if (!p) return;
      if (t.closest('[data-pplay]')) { playSongs(p.songs.map(songOf).filter(Boolean)); paint(); return; }
      if (t.closest('[data-pedit]')) { editing = editing === p.id ? null : p.id; paint(); return; }
      if (t.closest('[data-pdel]')) {
        const b = t.closest('[data-pdel]');
        if (!b.dataset.armed) { b.dataset.armed = '1'; b.textContent = 'Delete?'; b.style.width = 'auto'; b.style.padding = '0 8px'; return; }
        playlists = playlists.filter(x => x.id !== p.id); if (editing === p.id) editing = null; persist(); paint(); return;
      }
      if (t.closest('#pnSave')) { const n = ($('#pnIn', sh).value || '').trim(); if (n) { p.name = n.slice(0, 80); persist(); paint(); } return; }
      if (t.closest('#paAdd')) { const v = $('#paSel', sh).value; if (v && !p.songs.includes(v)) { p.songs.push(v); persist(); paint(); } return; }
      const sr = t.closest('[data-sr]');
      if (sr) {
        const i = p.songs.indexOf(sr.dataset.sr);
        if (t.closest('[data-rm]')) p.songs.splice(i, 1);
        else if (t.closest('[data-up]') && i > 0) [p.songs[i - 1], p.songs[i]] = [p.songs[i], p.songs[i - 1]];
        else if (t.closest('[data-dn]') && i < p.songs.length - 1) [p.songs[i + 1], p.songs[i]] = [p.songs[i], p.songs[i + 1]];
        else return;
        persist(); paint();
      }
    }
  };
  body.onchange = e => {
    const c = e.target.closest('[data-sel]'); if (!c) return;
    const rid = c.closest('[data-r]').dataset.r;
    if (c.checked) picked.add(rid); else picked.delete(rid);
    paint();
  };
  const saveRename = () => {
    const i = $('#rnIn', sh); if (!i || !renaming) return;
    const m = songOf(renaming); const v = i.value.trim();
    renaming = null;
    if (m && v) { m.label = v.slice(0, 200); persist(); }
    paint();
  };
  body.onkeydown = e => {
    if (e.target.id === 'rnIn') { if (e.key === 'Enter') saveRename(); else if (e.key === 'Escape') { renaming = null; paint(); } }
    if (e.target.id === 'pnIn' && e.key === 'Enter') $('#pnSave', sh).click();
    if (e.target.id === 'plName' && e.key === 'Enter') { const b = $('#plMake', sh) || $('#plNew', sh); if (b) b.click(); }
  };
  body.addEventListener('focusout', e => { if (e.target.id === 'rnIn') setTimeout(saveRename, 0); });
  paint();
}

