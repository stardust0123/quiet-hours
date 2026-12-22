// Desk lamp and light
// ---------- lamp ----------
$('#lamp').onclick = () => document.body.classList.toggle('dark');

// the light follows the cursor at night; the lamp head bends to aim at it
let mouse = null, aim = null;
document.addEventListener('mousemove', e => { mouse = { x: e.clientX, y: e.clientY }; });
document.addEventListener('touchmove', e => { const t = e.touches[0]; if (t) mouse = { x: t.clientX, y: t.clientY }; }, { passive: true });
function lightLoop() {
  const desk = $('.desk'), r = desk.getBoundingClientRect();
  const ds = (r.width / 440) || 1;
  const dark = document.body.classList.contains('dark');
  const tx = dark && mouse ? mouse.x : r.left + 152 * ds;
  const ty = dark && mouse ? mouse.y : r.top + 128 * ds;
  if (!aim) aim = { x: tx, y: ty };
  aim.x += (tx - aim.x) * 0.14;
  aim.y += (ty - aim.y) * 0.14;
  const root = document.documentElement.style;
  root.setProperty('--lx', aim.x + 'px');
  root.setProperty('--ly', aim.y + 'px');
  root.setProperty('--bx', (r.left + 152 * ds) + 'px');
  root.setProperty('--by', (r.top + 128 * ds) + 'px');
  const lx = 152, ly = 128; // the lamp always points at the book
  let head = Math.atan2(ly - 46, lx - 38) * 180 / Math.PI - 90;
  if (head < -180) head += 360;
  head = Math.max(-85, Math.min(70, head));
  const hr = head * Math.PI / 180;
  const ox = 38 + (-Math.cos(hr) - 8 * Math.sin(hr));
  const oy = 46 + (-Math.sin(hr) + 8 * Math.cos(hr));
  const dx = lx - ox, dy = ly - oy;
  const dist = Math.min(Math.hypot(dx, dy), 240);
  const beam = $('.beam'), pool = $('.pool');
  $('#lampHead').style.transform = 'rotate(' + head.toFixed(1) + 'deg)';
  beam.style.left = ox.toFixed(1) + 'px';
  beam.style.top = oy.toFixed(1) + 'px';
  beam.style.width = dist.toFixed(1) + 'px';
  beam.style.height = Math.max(50, dist * 0.8).toFixed(1) + 'px';
  beam.style.transform = 'translateY(-50%) rotate(' + Math.atan2(dy, dx).toFixed(3) + 'rad)';
  pool.style.left = (lx - 58).toFixed(1) + 'px';
  pool.style.top = (ly - 35).toFixed(1) + 'px';
  requestAnimationFrame(lightLoop);
}

