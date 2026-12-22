// The view outside the window and the plant garden
// ---------- the view outside the window (3D layers, random scenes) ----------
const VIEWS = ['city', 'forest', 'sea', 'mountain'];
let viewKind = 'city', viewSeq = 0;
const R = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const fx = n => (+n).toFixed(1);
const L = (z, s) => `<g class='L' data-z='${z}'>${s}</g>`;
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const f = c => Math.max(0, Math.min(255, Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k)));
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(c => f(c).toString(16).padStart(2, '0')).join('');
}
// a building with a front, a side and a roof face
function box(x, by, w, h, d, col, night, rows, cols) {
  const side = x + w / 2 < 150 ? 1 : -1;
  const dx = side * d, dy = -d * 0.45, xe = side === 1 ? x + w : x;
  const front = night ? shade(col, -0.62) : col;
  let s = `<rect x='${fx(x)}' y='${fx(by - h)}' width='${fx(w)}' height='${fx(h)}' fill='${front}'/>`;
  s += `<polygon points='${fx(xe)},${fx(by - h)} ${fx(xe + dx)},${fx(by - h + dy)} ${fx(xe + dx)},${fx(by + dy)} ${fx(xe)},${fx(by)}' fill='${shade(front, -0.3)}'/>`;
  s += `<polygon points='${fx(x)},${fx(by - h)} ${fx(x + w)},${fx(by - h)} ${fx(x + w + dx)},${fx(by - h + dy)} ${fx(x + dx)},${fx(by - h + dy)}' fill='${shade(front, 0.22)}'/>`;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const wx = x + (c + 0.5) * w / cols - 1.8, wy = by - h + 8 + r * ((h - 14) / rows);
    if (!night) { s += `<rect x='${fx(wx)}' y='${fx(wy)}' width='3.6' height='4.6' fill='#eaf5fb' opacity='.8'/>`; continue; }
    if (Math.random() < 0.35) continue;
    s += `<rect x='${fx(wx)}' y='${fx(wy)}' width='3.6' height='4.6' fill='#ffd98a'><animate attributeName='opacity' values='1;${fx(R(.1, .35))};1' dur='${fx(R(3, 9))}s' begin='-${fx(R(0, 6))}s' repeatCount='indefinite'/></rect>`;
  }
  return s;
}
function car(col, night, bus) {
  const w = bus ? 30 : 18, h = bus ? 9 : 5;
  let s = `<rect x='${-w / 2}' y='${-h}' width='${w}' height='${h}' rx='1.5' fill='${col}'/>`;
  s += bus ? `<rect x='${-w / 2 + 2}' y='${-h + 1.5}' width='${w - 4}' height='3' fill='${night ? '#ffd98a' : '#cfe3ea'}'/>`
    : `<path d='M-5 ${-h} L-3 ${-h - 4} H3 L6 ${-h}Z' fill='${shade(col, -0.15)}'/><rect x='-2.6' y='${-h - 3.2}' width='5.2' height='2.4' fill='${night ? '#ffd98a' : '#cfe3ea'}'/>`;
  s += `<circle cx='${-w / 2 + 4}' cy='0' r='2' fill='#1b1b1f'/><circle cx='${w / 2 - 4}' cy='0' r='2' fill='#1b1b1f'/>`;
  if (night) s += `<polygon points='${w / 2},${-h / 2 - 1} ${w / 2 + 22},${-h / 2 - 5} ${w / 2 + 22},${-h / 2 + 3}' fill='#fff3b0' opacity='.35'/><circle cx='${w / 2}' cy='${-h / 2}' r='1.2' fill='#fff7c8'/><circle cx='${-w / 2}' cy='${-h / 2}' r='1.2' fill='#ff5a4a'/>`;
  return s;
}
function traffic(night) {
  const cols = ['#d9534f', '#f0ad4e', '#4a90d9', '#e8e8e8', '#5cb85c', '#8e6bd6'];
  const road = `<rect x='-80' y='344' width='460' height='46' fill='${night ? '#141a2b' : '#59616d'}'/><line x1='-80' y1='367' x2='380' y2='367' stroke='${night ? '#8e93a3' : '#e8e8e0'}' stroke-width='1' stroke-dasharray='8 8' opacity='.6'/>`;
  const lane = (y, dir, n) => {
    let o = '';
    for (let i = 0; i < n; i++) {
      const dur = R(14, 26), bus = Math.random() < 0.2;
      const a = dir > 0 ? '-40 0' : '340 0', b = dir > 0 ? '340 0' : '-40 0';
      o += `<g transform='translate(0 ${y})'><g><animateTransform attributeName='transform' type='translate' from='${a}' to='${b}' dur='${fx(dur)}s' begin='-${fx(R(0, dur))}s' repeatCount='indefinite'/><g transform='scale(${dir} 1)'>${car(pick(cols), night, bus)}</g></g></g>`;
    }
    return o;
  };
  return road + lane(360, 1, 3) + lane(381, -1, 3);
}
function cityScene(night) {
  const fc = night ? '#17233f' : '#b7cadb';
  let far = '';
  for (let x = -70; x < 370; x += 21) { const h = R(40, 120); far += `<rect x='${x}' y='${fx(310 - h)}' width='20' height='${fx(h + 140)}' fill='${fc}'/>`; }
  const pal = night ? ['#3b4a6b', '#43506b', '#4a4663', '#3a5266'] : ['#9fb5c9', '#a9b9a8', '#c7b9a5', '#b0a6c0', '#c9a79b'];
  const items = [];
  for (let x = -60; x < 370;) { const w = R(30, 46), h = R(70, 160), d = R(8, 14); items.push({ x, w, h, d, col: pick(pal) }); x += w + d + R(0, 6); }
  items.sort((a, b) => Math.abs(b.x + b.w / 2 - 150) - Math.abs(a.x + a.w / 2 - 150));
  let mid = items.map(b => box(b.x, 335, b.w, b.h, b.d, b.col, night, Math.floor(b.h / 20), Math.floor(b.w / 11))).join('');
  mid += `<rect x='-80' y='335' width='460' height='120' fill='${night ? '#0c1426' : '#7f8f9e'}'/>`;
  let near = box(-26, 450, 62, 330, 24, night ? '#46506e' : '#c2a89a', night, 14, 4) + box(262, 450, 58, 280, 24, night ? '#3d4d6a' : '#9db2c3', night, 12, 4);
  if (night) near += `<circle cx='5' cy='116' r='2' fill='#ff4d4d'><animate attributeName='opacity' values='1;0;1' dur='2s' repeatCount='indefinite'/></circle>`;
  return L(.22, far) + L(.5, mid) + L(.7, traffic(night)) + L(.9, near);
}
function hill(y, amp, col) { return `<path d='M-80 ${y} Q ${fx(R(0, 80))} ${fx(y - amp)} 150 ${y} T 380 ${y} V 460 H -80Z' fill='${col}'/>`; }
function tree(x, by, s, night, u) {
  const tr = night ? '#3a2a22' : '#7a5636', cn = `url(#${u}${night ? 'tn' : 'tg'})`;
  return `<ellipse cx='${fx(x)}' cy='${fx(by)}' rx='${fx(14 * s)}' ry='${fx(3 * s)}' fill='#000' opacity='.18'/>`
    + `<rect x='${fx(x - 2 * s)}' y='${fx(by - 16 * s)}' width='${fx(2 * s)}' height='${fx(16 * s)}' fill='${tr}'/>`
    + `<rect x='${fx(x)}' y='${fx(by - 16 * s)}' width='${fx(2 * s)}' height='${fx(16 * s)}' fill='${shade(tr, -0.3)}'/>`
    + `<circle cx='${fx(x - 9 * s)}' cy='${fx(by - 22 * s)}' r='${fx(11 * s)}' fill='${cn}'/>`
    + `<circle cx='${fx(x + 9 * s)}' cy='${fx(by - 22 * s)}' r='${fx(11 * s)}' fill='${cn}'/>`
    + `<circle cx='${fx(x)}' cy='${fx(by - 28 * s)}' r='${fx(15 * s)}' fill='${cn}'/>`;
}
function sway(x, y, inner, dur) {
  return `<g><animateTransform attributeName='transform' type='rotate' values='-1.2 ${x} ${y};1.2 ${x} ${y};-1.2 ${x} ${y}' dur='${dur}s' repeatCount='indefinite'/>${inner}</g>`;
}
function forestScene(night, u) {
  const hc = night ? ['#13233a', '#0f1f33', '#0b1a2a'] : ['#a8d3b8', '#76b98a', '#4f9e69'];
  let rows = '';
  for (let x = -50; x < 360; x += R(34, 48)) rows += tree(x, 332 + R(-5, 5), R(.7, 1.05), night, u);
  const big = sway(20, 410, tree(20, 410, 2.6, night, u), 7) + sway(285, 410, tree(285, 410, 2.0, night, u), 6);
  let fly = '';
  if (night) for (let i = 0; i < 12; i++) fly += `<circle cx='${fx(R(0, 300))}' cy='${fx(R(250, 380))}' r='1.6' fill='#e8ff9a'><animate attributeName='opacity' values='0;1;0' dur='${fx(R(3, 6))}s' begin='-${fx(R(0, 5))}s' repeatCount='indefinite'/><animateTransform attributeName='transform' type='translate' values='0 0;6 -8;-4 -14;0 0' dur='${fx(R(6, 10))}s' repeatCount='indefinite'/></circle>`;
  return L(.2, hill(290, 26, hc[0])) + L(.4, hill(318, 22, hc[1])) + L(.6, hill(340, 18, hc[2]) + rows)
    + L(.8, fly) + L(1.0, `<rect x='-80' y='384' width='460' height='80' fill='${night ? '#08141f' : '#3e8a58'}'/>` + big);
}
function waves(y, col, op, dur) {
  let d = `M-80 ${y}`; for (let i = 0; i < 12; i++) d += ' q10 -5 20 0 t20 0';
  return `<path d='${d}' fill='none' stroke='${col}' stroke-width='1.4' opacity='${op}'><animateTransform attributeName='transform' type='translate' values='0 0;-40 0' dur='${dur}s' repeatCount='indefinite'/></path>`;
}
function seaScene(night, u, sx) {
  const wc = night ? '#8fb4e8' : '#ffffff';
  let refl = '';
  for (let i = 0; i < 6; i++) refl += `<ellipse cx='${sx}' cy='${275 + i * 11}' rx='${fx(22 - i * 3)}' ry='1.6' fill='${night ? '#f7efd4' : '#fff3b8'}' opacity='${night ? .35 : .55}'/>`;
  const sea = `<rect x='-80' y='270' width='460' height='200' fill='url(#${u}${night ? 'seaN' : 'sea'})'/>` + refl + waves(284, wc, .35, 9) + waves(298, wc, .4, 7);
  const hull = night ? '#2a1d14' : '#6b4a2f', sail = night ? '#7a8196' : '#f5f0e6';
  const boat = `<g transform='translate(190 300)'><g><animateTransform attributeName='transform' type='translate' values='0 0;0 -2;0 0' dur='4s' repeatCount='indefinite'/><g><animateTransform attributeName='transform' type='rotate' values='-2 0 8;2 0 8;-2 0 8' dur='5s' repeatCount='indefinite'/>`
    + `<polygon points='-18,0 18,0 12,8 -12,8' fill='${hull}'/><polygon points='0,0 18,0 12,8 0,8' fill='${shade(hull, -0.3)}'/>`
    + `<polygon points='-1,-4 -1,-46 -17,-6' fill='${sail}'/><polygon points='2,-4 2,-38 18,-6' fill='${shade(sail, -0.15)}'/><rect x='-0.5' y='-48' width='1.2' height='48' fill='#3a2a1c'/>`
    + (night ? `<circle cx='0' cy='-48' r='2' fill='#ffd98a'/>` : '') + `</g></g></g>`;
  const beam = night ? `<g transform='translate(250 233)'><polygon points='0,0 140,-9 140,9' fill='#fff3b0' opacity='.55'><animateTransform attributeName='transform' type='scale' values='1 1;0.05 1;-1 1;0.05 1;1 1' dur='6s' repeatCount='indefinite'/></polygon></g>` : '';
  const house = `<polygon points='238,282 262,282 258,274 242,274' fill='${night ? '#2c2f3a' : '#7d7466'}'/>`
    + `<polygon points='243,274 257,274 255,232 245,232' fill='${night ? '#9aa0ad' : '#f4f1ea'}'/><polygon points='250,274 257,274 255,232 250,232' fill='${night ? '#6e7482' : '#d9d4c8'}'/>`
    + `<rect x='244' y='248' width='12' height='5' fill='${night ? '#7a2a2a' : '#d6453a'}'/><rect x='244' y='238' width='12' height='5' fill='${night ? '#7a2a2a' : '#d6453a'}'/>`
    + `<rect x='245' y='227' width='10' height='5' fill='${night ? '#ffe9a0' : '#cfe3ea'}'/><polygon points='244,227 256,227 250,220' fill='#3a3a40'/>`;
  return L(.3, sea) + L(.45, house + beam) + L(.55, boat) + L(.8, waves(322, wc, .5, 6) + waves(350, wc, .55, 5) + waves(380, wc, .6, 4));
}
function ridge(by, minH, maxH, light, dark, snow, step) {
  let s = '';
  for (let x = -90; x < 380; x += step) {
    const xl = x, xr = x + step * 1.6, xp = (xl + xr) / 2 + R(-8, 8), yp = by - R(minH, maxH), xm = xp + R(-10, 10);
    s += `<polygon points='${fx(xl)},${by + 90} ${fx(xp)},${fx(yp)} ${fx(xm)},${by + 90}' fill='${light}'/><polygon points='${fx(xm)},${by + 90} ${fx(xp)},${fx(yp)} ${fx(xr)},${by + 90}' fill='${dark}'/>`;
    const a = (xr - xl) * 0.09, c = (by - yp) * 0.22;
    s += `<polygon points='${fx(xp)},${fx(yp)} ${fx(xp - a)},${fx(yp + c)} ${fx(xp - a * .4)},${fx(yp + c * .7)} ${fx(xp + a * .2)},${fx(yp + c * 1.1)} ${fx(xp + a)},${fx(yp + c)}' fill='${snow}'/>`;
  }
  return s + `<rect x='-90' y='${by + 85}' width='480' height='120' fill='${dark}'/>`;
}
function pine(x, by, s, night) {
  const l = night ? '#17402f' : '#3d8b5a', d = night ? '#0e2a20' : '#2a6a43';
  let o = `<rect x='${fx(x - 1.5 * s)}' y='${fx(by - 8 * s)}' width='${fx(3 * s)}' height='${fx(8 * s)}' fill='${night ? '#2a1c16' : '#5a3d28'}'/>`;
  for (let k = 0; k < 3; k++) {
    const base = by - 6 * s - k * 11 * s, top = base - 18 * s, hw = (13 - k * 2.5) * s;
    o += `<polygon points='${fx(x)},${fx(top)} ${fx(x - hw)},${fx(base)} ${fx(x)},${fx(base)}' fill='${l}'/><polygon points='${fx(x)},${fx(top)} ${fx(x)},${fx(base)} ${fx(x + hw)},${fx(base)}' fill='${d}'/>`;
  }
  return o;
}
function mountainScene(night, u) {
  const c = night
    ? { f: ['#1f3358', '#16264a'], m: ['#182a4a', '#10203c'], n: ['#10302c', '#0a2220'], s: '#9fb2c8' }
    : { f: ['#b9cbe0', '#9fb4d0'], m: ['#8aa6c4', '#6f8bad'], n: ['#6fa38a', '#548a72'], s: '#f4f8fb' };
  let pines = '';
  for (let x = -40; x < 350; x += R(22, 34)) pines += pine(x, 396 + R(-3, 3), R(.9, 1.5), night);
  let aur = '';
  if (night) aur = L(.1, `<path d='M-80 120 Q 60 60 150 110 T 380 90 V 170 Q 240 200 150 160 T -80 180Z' fill='url(#${u}au)'><animate attributeName='opacity' values='.25;.6;.25' dur='9s' repeatCount='indefinite'/><animateTransform attributeName='transform' type='translate' values='0 0;14 -4;0 0' dur='11s' repeatCount='indefinite'/></path>`);
  return aur + L(.2, ridge(300, 50, 95, c.f[0], c.f[1], c.s, 80)) + L(.4, ridge(335, 45, 85, c.m[0], c.m[1], c.s, 70))
    + L(.65, ridge(372, 30, 60, c.n[0], c.n[1], c.s, 60)) + L(.95, pines);
}
function skyAndSun(night, u, sx) {
  const sky = L(0, `<rect x='-80' y='-60' width='460' height='520' fill='url(#${u}${night ? 'sn' : 'sd'})'/>`);
  if (!night) return sky + L(.05, `<circle cx='${sx}' cy='80' r='70' fill='url(#${u}sg)'/><circle cx='${sx}' cy='80' r='25' fill='#ffd75e'/>`);
  let st = '';
  for (let i = 0; i < 16; i++) st += `<circle cx='${fx(R(-20, 320))}' cy='${fx(R(0, 200))}' r='${fx(R(.8, 2))}' fill='#fff'><animate attributeName='opacity' values='1;.2;1' dur='${fx(R(2.5, 6))}s' begin='-${fx(R(0, 5))}s' repeatCount='indefinite'/></circle>`;
  return sky + L(.03, st) + L(.05, `<circle cx='${sx}' cy='80' r='46' fill='#f7efd4' opacity='.12'/><circle cx='${sx}' cy='80' r='25' fill='#f7efd4'/><circle cx='${sx - 7}' cy='74' r='4' fill='#e3d9b7'/><circle cx='${sx + 8}' cy='88' r='3' fill='#e3d9b7'/>`);
}
function cloudsAndBirds() {
  const cl = `<g fill='#fff' opacity='.95'><g><ellipse cx='0' cy='70' rx='34' ry='11'/><ellipse cx='20' cy='62' rx='22' ry='12'/><ellipse cx='-18' cy='64' rx='18' ry='9'/><animateTransform attributeName='transform' type='translate' from='-60 0' to='380 0' dur='60s' repeatCount='indefinite'/></g><g><ellipse cx='0' cy='150' rx='28' ry='9'/><ellipse cx='16' cy='144' rx='18' ry='10'/><animateTransform attributeName='transform' type='translate' from='160 0' to='400 0' dur='40s' repeatCount='indefinite'/></g></g>`;
  const bird = (w, y0, y1, y2, dur, begin) => `<path d='M0 0q${w / 2} -7 ${w} 0q${w / 2} -7 ${w} 0'><animate attributeName='d' values='M0 0q${w / 2} -7 ${w} 0q${w / 2} -7 ${w} 0;M0 0q${w / 2} 4 ${w} 0q${w / 2} 4 ${w} 0;M0 0q${w / 2} -7 ${w} 0q${w / 2} -7 ${w} 0' dur='.7s' begin='-${fx(R(0, 1))}s' repeatCount='indefinite'/><animateTransform attributeName='transform' type='translate' values='-40 ${y0};120 ${y1};340 ${y2}' dur='${dur}s' begin='${begin}s' repeatCount='indefinite'/></path>`;
  const birds = `<g fill='none' stroke='#2b3340' stroke-width='1.8' stroke-linecap='round'>${bird(10, 120, 100, 130, 14, 0)}${bird(8, 150, 135, 160, 17, -5)}${bird(8, 90, 75, 100, 22, -9)}</g>`;
  return L(.12, cl) + L(.6, birds);
}
function buildView(kind, u) {
  const tint = pick([['#8ecbec', '#e6f5fb'], ['#9bc4ee', '#f1ecf6'], ['#7fc0e0', '#f6efe0']]);
  const sx = Math.round(R(60, 240));
  const defs = `<defs><linearGradient id='${u}sd' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='${tint[0]}'/><stop offset='1' stop-color='${tint[1]}'/></linearGradient>`
    + `<linearGradient id='${u}sn' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#0b1730'/><stop offset='1' stop-color='#2a4470'/></linearGradient>`
    + `<radialGradient id='${u}sg'><stop offset='0' stop-color='#fff6c8' stop-opacity='.9'/><stop offset='1' stop-color='#fff6c8' stop-opacity='0'/></radialGradient>`
    + `<radialGradient id='${u}tg' cx='.35' cy='.3' r='.8'><stop offset='0' stop-color='#8fdc84'/><stop offset='1' stop-color='#2c7440'/></radialGradient>`
    + `<radialGradient id='${u}tn' cx='.35' cy='.3' r='.8'><stop offset='0' stop-color='#2c5a46'/><stop offset='1' stop-color='#0d2418'/></radialGradient>`
    + `<linearGradient id='${u}sea' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#4aa3d6'/><stop offset='1' stop-color='#1f6aa0'/></linearGradient>`
    + `<linearGradient id='${u}seaN' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#0f2447'/><stop offset='1' stop-color='#050d1f'/></linearGradient>`
    + `<linearGradient id='${u}au' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#6dffb0' stop-opacity='.7'/><stop offset='1' stop-color='#6dffb0' stop-opacity='0'/></linearGradient></defs>`;
  const scene = (night) => ({ city: cityScene, forest: forestScene, sea: seaScene, mountain: mountainScene })[kind](night, u, sx);
  const day = skyAndSun(false, u, sx) + cloudsAndBirds() + scene(false);
  const nt = skyAndSun(true, u, sx) + scene(true);
  return `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 300 400' preserveAspectRatio='xMidYMax slice'>${defs}<g class='n'>${nt}</g><g class='d'>${day}</g></svg>`;
}

function makeView(kind) {
  const u = 'v' + (++viewSeq) + '_';
  const div = document.createElement('div');
  div.className = 'view';
  div.style.opacity = '0';
  div.innerHTML = buildView(kind, u);
  $('.glass').appendChild(div);
  requestAnimationFrame(() => requestAnimationFrame(() => { div.style.opacity = '1'; }));
}
function setView(kind) {
  const old = $$('.glass .view');
  viewKind = kind;
  makeView(kind);
  setTimeout(() => old.forEach(o => o.remove()), 1900);
}
function nextView() { setView(pick(VIEWS.filter(k => k !== viewKind))); }

// depth: layers slide at different speeds and the whole view tilts with the cursor
let pnx = 0, pny = 0, psx = 0, psy = 0;
function parallax(t) {
  const w = $('.window').getBoundingClientRect();
  if (mouse && w.width) {
    pnx = Math.max(-1, Math.min(1, (mouse.x - (w.left + w.width / 2)) / (window.innerWidth / 2)));
    pny = Math.max(-1, Math.min(1, (mouse.y - (w.top + w.height / 2)) / (window.innerHeight / 2)));
  }
  psx += (pnx - psx) * 0.06;
  psy += (pny - psy) * 0.06;
  const ix = Math.sin(t / 5000), iy = Math.cos(t / 7000);
  $$('.glass .view').forEach(v => {
    v.style.transform = `rotateY(${(psx * 4 + ix * 1.2).toFixed(2)}deg) rotateX(${(-psy * 3 + iy * 0.8).toFixed(2)}deg)`;
    $$('.L', v).forEach(g => {
      const z = +g.dataset.z;
      g.style.transform = `translate(${((-psx * 16 + ix * 4) * z).toFixed(2)}px,${((-psy * 6 + iy * 2) * z).toFixed(2)}px)`;
    });
  });
  requestAnimationFrame(parallax);
}

// ---------- the garden: one plant gifted on the 1st of each month, 12 at most, resets each new year ----------
let firstUse = '', plantPreview = null;
function plantCount() {
  if (plantPreview !== null) return plantPreview;
  const now = new Date(), y = now.getFullYear();
  const f = new Date((firstUse || todayISO()) + 'T00:00:00');
  let n = 0;
  for (let m = 0; m < 12; m++) { const start = new Date(y, m, 1); if (start <= now && start > f) n++; }
  return Math.min(12, n);
}
function plantHTML(i, sample) {
  const pot = ['#c8553d', '#e9c46a', '#2a9d8f', '#6d597a', '#f4a261', '#cfc7b4'][i % 6];
  const g1 = '#6fbf7a', g2 = '#4a9a5e', g3 = '#2f7a46';
  const k = i % 4;
  let top = '';
  if (k === 0) {
    [-62, -38, -14, 14, 38, 62].forEach((a, j) => { top += `<ellipse cx='28' cy='44' rx='4.2' ry='11' transform='rotate(${a} 28 54)' fill='${j % 2 ? g2 : g1}'/>`; });
    top += `<ellipse cx='28' cy='45' rx='4' ry='10' fill='${g1}'/><ellipse cx='28' cy='44' rx='2' ry='6' fill='#9ad9a0'/>`;
  } else if (k === 1) {
    top = `<rect x='22' y='20' width='12' height='36' rx='6' fill='${g2}'/><rect x='28' y='20' width='6' height='36' rx='3' fill='${g3}'/><path d='M22 38 H16 V30' stroke='${g2}' stroke-width='5' fill='none' stroke-linecap='round' stroke-linejoin='round'/><circle cx='28' cy='19' r='3.4' fill='#ff7aa8'/>`;
  } else if (k === 2) {
    [-52, -32, -12, 10, 30, 50].forEach((a, j) => { top += `<path d='M28 54 Q28 36 28 ${24 + (j % 3) * 4}' stroke='${j % 2 ? g2 : g1}' stroke-width='3.4' stroke-linecap='round' fill='none' transform='rotate(${a} 28 54)'/>`; });
  } else {
    top = `<rect x='26' y='32' width='2' height='22' fill='#7a5636'/><rect x='28' y='32' width='2' height='22' fill='#5c3f26'/><circle cx='20' cy='30' r='9' fill='url(#pg${i})'/><circle cx='36' cy='30' r='9' fill='url(#pg${i})'/><circle cx='28' cy='22' r='11' fill='url(#pg${i})'/>`;
    if (i % 2) top += `<circle cx='24' cy='20' r='1.8' fill='#ff9ec0'/><circle cx='33' cy='26' r='1.8' fill='#ff9ec0'/>`;
  }
  const potSvg = `<polygon points='12,58 44,58 40,82 16,82' fill='${pot}'/><polygon points='28,58 44,58 40,82 28,82' fill='${shade(pot, -0.25)}'/><rect x='10' y='54' width='36' height='6' rx='2' fill='${shade(pot, 0.2)}'/><rect x='28' y='54' width='18' height='6' rx='2' fill='${shade(pot, -0.05)}'/>`;
  const mon = new Date(2000, i, 1).toLocaleDateString(undefined, { month: 'long' });
  return `<div class='plant' style='--i:${i}' title='${sample ? 'A sample plant. Your first real one arrives on the 1st.' : 'Gifted on 1 ' + mon}'><svg viewBox='0 0 56 84'><defs><radialGradient id='pg${i}' cx='.35' cy='.3' r='.8'><stop offset='0' stop-color='#8fdc84'/><stop offset='1' stop-color='#2c7440'/></radialGradient></defs><g class='sw'>${top}</g>${potSvg}</svg></div>`;
}
// even months go on the book shelf, odd months on the film shelf
function plantsHTML(type) {
  const real = plantCount();
  const n = Math.max(real, 1);
  let out = '';
  for (let i = 0; i < n; i++) out += plantHTML(i, real === 0);
  return out || `<span class='ghost'>another plant arrives on the 1st</span>`;
}

