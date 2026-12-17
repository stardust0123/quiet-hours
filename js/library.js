// Library panel and monthly report
// ---------- library ----------
function renderLibraryIfOpen() { if (!$('#library').hidden) renderLibrary(); }
function renderLibrary() {
  paintFocus();
  const done = items.filter(i => i.status === 'done');
  const month = todayISO().slice(0, 7);
  const monthCount = done.filter(i => (i.date || '').startsWith(month)).length;
  const rated = done.filter(i => i.stars);
  const avg = rated.length ? (rated.reduce((s, i) => s + i.stars, 0) / rated.length).toFixed(1) : '—';
  $('#libStats').innerHTML = `
    <div class="stat"><b>${monthCount}</b><span>finished this month</span></div>
    <div class="stat"><b>${done.length}</b><span>finished total</span></div>
    <div class="stat"><b>${items.length - done.length}</b><span>in progress</span></div>
    <div class="stat"><b>${avg}</b><span>average rating</span></div>
    <div class="stat"><b>${pagesReadTotal()}</b><span>pages read (PDF reader)</span></div>`;
  const rows = items
    .filter(i => (libFilter.type === 'all' || i.type === libFilter.type)
      && (libFilter.status === 'all' || i.status === libFilter.status)
      && (!libFilter.q || (i.title + ' ' + i.creator).toLowerCase().includes(libFilter.q)))
    .sort(byDateDesc);
  $('#libBody').innerHTML = rows.map(i => `
    <tr data-id="${i.id}">
      <td><span class="dot" style="background:${i.color}"></span>${esc(i.title)}</td>
      <td>${esc(i.creator)}</td>
      <td>${i.type === 'book' ? 'Book' : 'Film'}</td>
      <td>${statusLabel(i)}</td>
      <td class="rate">${i.stars ? '★'.repeat(i.stars) + '<i>' + '★'.repeat(5 - i.stars) + '</i>' : '—'}</td>
      <td>${fmtDate(i.date)}</td>
    </tr>`).join('') || `<tr><td colspan="6" class="muted">Nothing here yet.</td></tr>`;
}
function openLibrary() {
  $('#library').hidden = false;
  renderLibrary();
  $('#repMonth').value = todayISO().slice(0, 7);
  showReport();
}

// ---------- monthly report ----------
function spineSVG(it, x, base, w, h) {
  const style = it.spine || (it.type === 'book' ? settings.bookStyle : settings.filmStyle);
  const c = it.color || '#888888', t = it.tc || textColor(c), y = base - h, cx = x + w / 2, X = fx(x), Wd = fx(w);
  let s = '';
  if (it.type === 'book') {
    let fam = 'Georgia, serif', fw = 600, fs = 12, fill = t, tcy = y + h / 2, ital = '', up = false;
    s += `<rect x='${X}' y='${y}' width='${Wd}' height='${h}' rx='${style === 'pastel' ? 9 : 2}' fill='${c}'/>`;
    if (style === 'classic') s += `<rect x='${X}' y='${y}' width='${Wd}' height='9' fill='#fff' opacity='.22'/><rect x='${X}' y='${base - 9}' width='${Wd}' height='9' fill='#000' opacity='.18'/>`;
    else if (style === 'bold') { s += `<rect x='${X}' y='${y + 14}' width='${Wd}' height='12' fill='#111'/><rect x='${X}' y='${base - 26}' width='${Wd}' height='12' fill='#111'/>`; fam = 'Helvetica, Arial, sans-serif'; fw = 800; up = true; }
    else if (style === 'band') { s += `<rect x='${X}' y='${y}' width='${Wd}' height='26' fill='${t}'/>`; tcy = y + 26 + (h - 26) / 2; fam = 'Helvetica, Arial, sans-serif'; fw = 800; up = true; }
    else if (style === 'stripes') { for (let k = 4; k < w; k += 5) s += `<rect x='${fx(x + k)}' y='${y}' width='1' height='${h}' fill='${t}' opacity='.4'/>`; }
    else if (style === 'dots') { for (let k = 5; k < w; k += 9) for (let j = 8; j < h; j += 9) s += `<circle cx='${fx(x + k)}' cy='${y + j}' r='1.6' fill='${t}' opacity='.3'/>`; }
    else if (style === 'frame') { s += `<rect x='${fx(x + 5)}' y='${y + 5}' width='${fx(w - 10)}' height='${h - 10}' fill='none' stroke='${t}' stroke-width='1'/>`; ital = 'italic'; }
    else if (style === 'minimal') { s += `<rect x='${fx(x + 3)}' y='${y + 24}' width='${fx(w - 6)}' height='${h - 48}' fill='#f8f5ec'/>`; fill = '#1c1c1e'; fam = 'Helvetica, Arial, sans-serif'; fw = 500; fs = 11; }
    else if (style === 'photo') { s += `<rect x='${X}' y='${base - 46}' width='${Wd}' height='46' fill='#8a8f88' opacity='.85'/>`; tcy = y + (h - 46) / 2; }
    else if (style === 'plain') { s += `<rect x='${fx(cx - 3.5)}' y='${base - 13}' width='7' height='7' fill='none' stroke='${t}'/>`; fam = 'Helvetica, Arial, sans-serif'; fw = 700; fs = 13; tcy = y + (h - 14) / 2; }
    else if (style === 'script') { ital = 'italic'; fs = 15; fw = 700; }
    else if (style === 'pastel') { ital = 'italic'; fs = 13; }
    s += `<rect x='${X}' y='${y}' width='5' height='${h}' fill='#000' opacity='.16'/><rect x='${fx(x + w - 4)}' y='${y}' width='4' height='${h}' fill='#fff' opacity='.14'/>`;
    const n = Math.max(5, Math.floor((h - 40) / (fs * 0.6)));
    let tt = trunc(it.title, n); if (up) tt = tt.toUpperCase();
    s += `<text transform='translate(${fx(cx)},${fx(tcy)}) rotate(-90)' text-anchor='middle' dy='.35em' font-size='${fs}' font-family='${fam}' font-weight='${fw}' font-style='${ital || 'normal'}' fill='${fill}'>${esc(tt)}</text>`;
    return s;
  }
  const lx = x + 6, ly = y + 40, lw = w - 12, lh = h - 52;
  s += `<rect x='${X}' y='${y}' width='${Wd}' height='${h}' rx='2' fill='#16161b'/><rect x='${X}' y='${y}' width='${Wd}' height='${h}' rx='2' fill='none' stroke='#fff' stroke-opacity='.08'/>`;
  s += `<rect x='${fx(cx - 7)}' y='${y + 12}' width='14' height='18' fill='#8e9096'/>`;
  const lab = style === 'sticker' ? '#faf8f2' : style === 'mono' ? '#101010' : c;
  s += `<rect x='${fx(lx)}' y='${ly}' width='${fx(lw)}' height='${lh}' fill='${lab}'${style === 'mono' ? ` stroke='${c}'` : ''}/>`;
  if (style === 'stripe') s += `<rect x='${fx(lx)}' y='${ly}' width='5' height='${fx(lh / 3)}' fill='#ff3b6b'/><rect x='${fx(lx)}' y='${fx(ly + lh / 3)}' width='5' height='${fx(lh / 3)}' fill='#ffd60a'/><rect x='${fx(lx)}' y='${fx(ly + 2 * lh / 3)}' width='5' height='${fx(lh / 3)}' fill='#3ec5ff'/>`;
  if (style === 'sticker') s += `<circle cx='${fx(cx)}' cy='${ly + 9}' r='4' fill='${c}'/>`;
  if (style === 'neon') s += `<rect x='${fx(lx - 1)}' y='${ly - 1}' width='${fx(lw + 2)}' height='${lh + 2}' fill='none' stroke='${c}' stroke-width='2' opacity='.6'/>`;
  const tf = style === 'sticker' ? '#1c1c1e' : style === 'mono' ? c : t;
  const tcy = ly + lh / 2 + (style === 'sticker' ? 8 : 0);
  const n = Math.max(5, Math.floor((lh - (style === 'sticker' ? 22 : 6)) / 6.4));
  s += `<text transform='translate(${fx(cx + (style === 'stripe' ? 2.5 : 0))},${fx(tcy)}) rotate(-90)' text-anchor='middle' dy='.35em' font-size='10.5' font-family='Arial Narrow, Arial, sans-serif' font-weight='800' fill='${tf}'>${esc(trunc(it.title, n).toUpperCase())}</text>`;
  return s;
}
function shelfRows(list, base0, h, mon) {
  const gap = 6, maxW = 940, step = h + 66;
  const rows = [[]];
  let used = 0;
  list.forEach(it => {
    const w = it.type === 'book' ? bookW(it) : 34;
    if (used + w > maxW && rows[rows.length - 1].length) { rows.push([]); used = 0; }
    rows[rows.length - 1].push({ it, w });
    used += w + gap;
  });
  let out = '';
  rows.forEach((row, r) => {
    const base = base0 + r * step;
    out += `<rect x='50' y='${base}' width='980' height='8' rx='2' fill='#e2dfd6'/><rect x='50' y='${base + 8}' width='980' height='2' fill='#d2cec4'/>`;
    if (!row.length) out += `<text x='70' y='${base - 50}' font-size='16' font-style='italic' fill='#b9b5ab' font-family='Georgia, serif'>Nothing finished in ${mon} yet.</text>`;
    let x = 70;
    row.forEach((o, i) => {
      const hh = o.it.type === 'book' ? h : h - 5;
      out += `<text x='${fx(x + o.w / 2)}' y='${base - hh - 8 - (i % 2 ? 16 : 0)}' text-anchor='middle' font-size='11' fill='#e0a526' font-family='Helvetica, Arial, sans-serif'>${o.it.stars ? '★'.repeat(o.it.stars) : '–'}</text>`;
      out += spineSVG(o.it, x, base, o.w, hh);
      x += o.w + gap;
    });
  });
  return { svg: out, h: base0 + (rows.length - 1) * step + 40 };
}
function shelfRowOld(list, base, h, kind, label, mon) {
  const gap = 6, ws = list.map(it => kind === 'book' ? bookW(it) : 34);
  const total = ws.reduce((a, b) => a + b + gap, 0);
  const k = Math.min(1, 930 / Math.max(total, 1));
  let out = `<text x='60' y='${base - h - 46}' font-size='12' letter-spacing='3' fill='#8d8a83' font-family='Helvetica, Arial, sans-serif'>${label}</text>`;
  out += `<rect x='50' y='${base}' width='980' height='8' rx='2' fill='#e2dfd6'/><rect x='50' y='${base + 8}' width='980' height='2' fill='#d2cec4'/>`;
  if (!list.length) return out + `<text x='70' y='${base - 50}' font-size='16' font-style='italic' fill='#b9b5ab' font-family='Georgia, serif'>Nothing finished in ${mon} yet.</text>`;
  let x = 70;
  list.forEach((it, i) => {
    const w = Math.max(14, ws[i] * k);
    out += `<text x='${fx(x + w / 2)}' y='${base - h - 8 - (i % 2 ? 16 : 0)}' text-anchor='middle' font-size='11' fill='#e0a526' font-family='Helvetica, Arial, sans-serif'>${it.stars ? '★'.repeat(it.stars) : '–'}</text>`;
    out += spineSVG(it, x, base, w, h);
    x += w + gap * k;
  });
  return out;
}
function buildReport(ym) {
  const list = items.filter(i => i.status === 'done' && (i.date || '').startsWith(ym)).sort((a, b) => a.date.localeCompare(b.date));
  const books = list.filter(i => i.type === 'book'), films = list.filter(i => i.type === 'film');
  const [y, m] = ym.split('-').map(Number);
  const mon = new Date(y, (m || 1) - 1, 1).toLocaleDateString('en-US', { month: 'short' });
  const W = 1080;
  const shelf = shelfRows(list, 690, 170, mon + ' ' + y);
  const H = shelf.h;
  const pages = books.reduce((s, i) => s + (+i.len || 0), 0);
  const rated = list.filter(i => i.stars);
  const avg = rated.length ? (rated.reduce((s, i) => s + i.stars, 0) / rated.length).toFixed(1) : '—';
  const top = list.filter(i => i.notes).sort((a, b) => (b.stars || 0) - (a.stars || 0)).slice(0, 3);
  const notes = top.map((it, i) => `
    <text x='480' y='${150 + i * 80}' font-size='15' font-weight='600' fill='#1c1c1e' font-family='Helvetica, Arial, sans-serif'>#0${i + 1}  ${esc(trunc(it.title, 36))}</text>
    <text x='480' y='${176 + i * 80}' font-size='14' font-style='italic' fill='#5a5852' font-family='Georgia, serif'>“${esc(trunc(it.notes, 64))}”</text>`).join('');
  return `<svg xmlns='http://www.w3.org/2000/svg' width='${W}' height='${H}' viewBox='0 0 ${W} ${H}'>
    <rect width='${W}' height='${H}' fill='#fbfaf7'/>
    <text x='50' y='62' font-size='22' font-style='italic' font-family='Georgia, serif' fill='#1c1c1e'>Quiet Hours</text>
    <text x='50' y='92' font-size='14' font-family='Helvetica, Arial, sans-serif' fill='#8d8a83'>${books.length} book${books.length === 1 ? '' : 's'} · ${films.length} film${films.length === 1 ? '' : 's'} · ${pages} pages · average ${avg}/5</text>
    <circle cx='230' cy='270' r='150' fill='#f26b1d'/>
    <text x='230' y='285' text-anchor='middle' font-size='110' font-weight='700' fill='#fff' font-family='Helvetica, Arial, sans-serif'>${mon}</text>
    <text x='230' y='335' text-anchor='middle' font-size='26' fill='#fff' font-family='Helvetica, Arial, sans-serif'>${y}</text>
    ${notes}
    ${shelf.svg}
  </svg>`;
}
function buildReportOld(ym) {
  const list = items.filter(i => i.status === 'done' && (i.date || '').startsWith(ym)).sort((a, b) => a.date.localeCompare(b.date));
  const [y, m] = ym.split('-').map(Number);
  const mon = new Date(y, (m || 1) - 1, 1).toLocaleDateString('en-US', { month: 'short' });
  const W = 1080, H = 900, base = 640, maxH = 400, n = list.length;
  const bw = n ? Math.max(14, Math.min(64, Math.floor((W - 200) / n) - 10)) : 0;
  const pages = list.reduce((s, i) => s + (i.type === 'book' ? (+i.len || 0) : 0), 0);
  const rated = list.filter(i => i.stars);
  const avg = rated.length ? (rated.reduce((s, i) => s + i.stars, 0) / rated.length).toFixed(1) : '—';

  let bars = '';
  list.forEach((it, i) => {
    const x = 80 + i * (bw + 10);
    const h = Math.max(26, (it.stars || 0) / 5 * maxH);
    const y0 = base - h;
    bars += `<rect x="${x}" y="${y0}" width="${bw}" height="${h}" rx="3" fill="${it.color}"/>`;
    bars += `<text x="${x + bw / 2}" y="${y0 - 10}" text-anchor="middle" font-size="13" fill="#1c1c1e">${it.stars ? '★'.repeat(it.stars) : '–'}</text>`;
    bars += `<text transform="translate(${x + bw / 2 + 5},${base + 14}) rotate(90)" font-size="14" font-weight="600" fill="#1c1c1e" font-family="Helvetica, Arial, sans-serif">${esc(trunc(it.title, 28))}</text>`;
  });
  const top = list.filter(i => i.notes).sort((a, b) => (b.stars || 0) - (a.stars || 0)).slice(0, 3);
  const notes = top.map((it, i) => `
    <text x="640" y="${120 + i * 74}" font-size="15" font-weight="600" fill="#1c1c1e" font-family="Helvetica, Arial, sans-serif">#0${i + 1}  ${esc(trunc(it.title, 32))}</text>
    <text x="640" y="${146 + i * 74}" font-size="14" font-style="italic" fill="#5a5852" font-family="Georgia, serif">“${esc(trunc(it.notes, 60))}”</text>`).join('');
  const empty = n ? '' : `<text x="540" y="400" text-anchor="middle" font-size="22" fill="#8d8a83" font-family="Helvetica, Arial, sans-serif">Nothing finished in ${mon} ${y} yet.</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <rect width="${W}" height="${H}" fill="#fbfaf7"/>
    <text x="50" y="62" font-size="22" font-style="italic" font-family="Georgia, serif" fill="#1c1c1e">Quiet Hours</text>
    <text x="50" y="92" font-size="14" font-family="Helvetica, Arial, sans-serif" fill="#8d8a83">${n} finished · ${pages} pages · average ${avg}/5</text>
    <circle cx="250" cy="330" r="200" fill="#f26b1d"/>
    <text x="250" y="392" text-anchor="middle" font-size="170" font-weight="700" fill="#fff" font-family="Helvetica, Arial, sans-serif">${mon}</text>
    <text x="250" y="442" text-anchor="middle" font-size="26" fill="#fff" font-family="Helvetica, Arial, sans-serif">${y}</text>
    ${notes}
    <line x1="60" y1="${base}" x2="1020" y2="${base}" stroke="#d6d2c8" stroke-width="1.5"/>
    ${bars}${empty}
  </svg>`;
}
function showReport() { $('#repOut').innerHTML = buildReport($('#repMonth').value || todayISO().slice(0, 7)); }
async function saveBlob(blob, name) {
  let dl = null;
  try { dl = await claude.use('downloads'); } catch (e) { dl = null; }
  if (!dl) {
    try {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      msg('Saved ' + name + '.');
    } catch (e) { msg('Could not save the file. Use Copy PNG or Copy SVG instead.'); }
    return;
  }
  try {
    await dl.save({ filename: name, data: blob });
    msg('Saved ' + name + '.');
  } catch (e) {
    msg('The file was not saved. Use Copy PNG or Copy SVG instead.');
  }
}
function reportPNG(cb) {
  const svg = buildReport($('#repMonth').value || todayISO().slice(0, 7));
  const img = new Image();
  img.onload = () => {
    // keep the picture's own proportions (double size), so the month circle stays round
    const sw = +(svg.match(/<svg[^>]*\swidth='(\d+)/) || [])[1] || 1080, sh = +(svg.match(/<svg[^>]*\sheight='(\d+)/) || [])[1] || 730;
    const c = document.createElement('canvas'); c.width = sw * 2; c.height = sh * 2;
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    c.toBlob(b => cb(b, svg), 'image/png');
  };
  img.onerror = () => msg('Could not render the report image.');
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
function msg(t) { $('#repMsg').textContent = t; }

