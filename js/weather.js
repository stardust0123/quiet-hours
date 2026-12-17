// Weather and ambient sound
// ---------- weather outside + ambient sound samples (all generated in the browser) ----------
const AMBIENT = [['off', 'Off'], ['light', 'Light rain'], ['heavy', 'Heavy rain'], ['wind', 'Wind'], ['brown', 'Brown noise']];
let weather = 'clear', ambId = 'off', ambVol = 0.5;
try {
  weather = localStorage.getItem('quiet-hours:wx') || 'clear';
  const sv = parseFloat(localStorage.getItem('quiet-hours:vol'));
  if (!isNaN(sv)) ambVol = Math.max(0, Math.min(1, sv));
} catch (e) {}
if (!['clear', 'light', 'storm'].includes(weather)) weather = 'clear';

let ac = null, master = null, amb = null;
const nbufs = {};
function audio() {
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain();
      master.gain.value = ambVol;
      master.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume();
  } catch (e) { ac = null; }
  return ac;
}
// Rain made of soft pink noise plus many tiny random drops, different in left and right ear.
// (Plain white noise sounds like a TV with no signal.)
function rainBuffer(heavy) {
  const sr = ac.sampleRate, len = Math.round(sr * 12), b = ac.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, sm = 0, sq = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
      const p = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
      sm += (p - sm) * 0.3;                 // take the hiss off the top
      d[i] = sm; sq += sm * sm;
    }
    const bed = (heavy ? 0.2 : 0.11) / Math.sqrt(sq / len);
    for (let i = 0; i < len; i++) d[i] *= bed;
    const n = Math.round((heavy ? 240 : 65) * 12), scale = heavy ? 0.55 : 1;
    for (let k = 0; k < n; k++) {            // one small drop: a short, quickly fading tone
      const pos = Math.floor(Math.random() * len), f = R(1300, 5200), dur = Math.floor(sr * R(0.005, 0.022));
      const amp = R(0.04, 0.3) * scale * (Math.random() < 0.1 ? 1.8 : 1), ph = Math.random() * 6.283;
      for (let i = 0; i < dur; i++) d[(pos + i) % len] += amp * Math.exp(-i / (dur * 0.25)) * Math.sin(ph + 6.283 * f * (1 + 0.4 * (1 - i / dur)) * i / sr);
    }
    for (let i = 0; i < len; i++) d[i] = Math.tanh(d[i] * 1.2);
  }
  return b;
}
function nbuf(kind) {
  if (nbufs[kind]) return nbufs[kind];
  if (kind === 'rainL' || kind === 'rainH') return (nbufs[kind] = rainBuffer(kind === 'rainH'));
  const len = ac.sampleRate * 3, b = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
  }
  return (nbufs[kind] = b);
}
function nsrc(kind, loop) { const s = ac.createBufferSource(); s.buffer = nbuf(kind); s.loop = !!loop; return s; }
function filt(type, f, q) { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; if (q) n.Q.value = q; return n; }
function chain(src, nodes, gain) {
  let p = src;
  nodes.forEach(n => { p.connect(n); p = n; });
  const g = ac.createGain(); g.gain.value = gain; p.connect(g);
  return g;
}
function buildAmbient(id) {
  const out = ac.createGain(); out.gain.value = 0; out.connect(master);
  const srcs = [];
  const add = (kind, nodes, gain) => { const s = nsrc(kind, true); srcs.push(s); chain(s, nodes, gain).connect(out); s.start(); };
  if (id === 'light' || id === 'heavy') {
    const heavy = id === 'heavy', rg = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain();
    rg.gain.value = heavy ? 0.85 : 0.75; lfo.frequency.value = heavy ? 0.07 : 0.1; lg.gain.value = 0.12;   // slow swell, like real rain
    lfo.connect(lg); lg.connect(rg.gain); lfo.start(); srcs.push(lfo);
    const s = nsrc(heavy ? 'rainH' : 'rainL', true); srcs.push(s);
    const hp = filt('highpass', heavy ? 250 : 450), lp = filt('lowpass', heavy ? 7500 : 8500);
    s.connect(hp); hp.connect(lp); lp.connect(rg); rg.connect(out); s.start();
    if (heavy) add('brown', [filt('lowpass', 220)], 0.3);
  }
  else if (id === 'wind') {
    const bp = filt('bandpass', 500, 0.8), lfo = ac.createOscillator(), lg = ac.createGain();
    lfo.frequency.value = 0.12; lg.gain.value = 220;
    lfo.connect(lg); lg.connect(bp.frequency); lfo.start(); srcs.push(lfo);
    add('brown', [bp], 1.4);
  } else add('brown', [], 0.7);
  out.gain.setTargetAtTime(1, ac.currentTime, 0.4);
  return { out, srcs };
}
function setAmbient(id) {
  ambId = id;
  if (amb) {
    const old = amb; amb = null;
    old.out.gain.setTargetAtTime(0, ac.currentTime, 0.2);
    setTimeout(() => { old.srcs.forEach(s => { try { s.stop(); } catch (e) {} }); try { old.out.disconnect(); } catch (e) {} }, 900);
  }
  if (id === 'off') return;
  if (!audio()) { ambId = 'off'; return; }
  amb = buildAmbient(id);
}
function setVolume(v) {
  ambVol = v;
  try { localStorage.setItem('quiet-hours:vol', v); } catch (e) {}
  if (master) master.gain.value = v;
}
function thunder() {
  if (!ac || ambId === 'off') return;
  const s = nsrc('brown', false), lp = filt('lowpass', 500), g = ac.createGain(), t = ac.currentTime;
  lp.frequency.setValueAtTime(500, t); lp.frequency.exponentialRampToValueAtTime(70, t + 3);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1.6, t + 0.08); g.gain.exponentialRampToValueAtTime(0.01, t + 3.2);
  s.connect(lp); lp.connect(g); g.connect(master);
  s.start(t, R(0, 1.5)); s.stop(t + 3.4);
}

// rain streaks on a canvas above the view
const rain = { ctx: null, drops: [], w: 0, h: 0, dpr: 1, run: false };
function newDrop(any) {
  const storm = weather === 'storm';
  return { x: R(-20, rain.w + 40), y: any ? R(0, rain.h) : R(-30, 0), len: storm ? R(14, 30) : R(8, 16), v: storm ? R(16, 26) : R(7, 11) };
}
function rainSetup() {
  const cv = $('#rainCv'), g = $('.glass');
  if (!cv || !g) return;
  rain.dpr = window.devicePixelRatio || 1; rain.w = g.clientWidth; rain.h = g.clientHeight;
  cv.width = Math.round(rain.w * rain.dpr); cv.height = Math.round(rain.h * rain.dpr);
  rain.ctx = cv.getContext('2d');
  const n = weather === 'storm' ? 170 : weather === 'light' ? 60 : 0;
  rain.drops = Array.from({ length: n }, () => newDrop(true));
  if (!rain.run) { rain.run = true; requestAnimationFrame(rainFrame); }
}
function rainFrame() {
  const c = rain.ctx;
  if (!c) { rain.run = false; return; }
  c.setTransform(rain.dpr, 0, 0, rain.dpr, 0, 0);
  c.clearRect(0, 0, rain.w, rain.h);
  if (!rain.drops.length) { rain.run = false; return; }
  const storm = weather === 'storm', wind = storm ? 0.32 : 0.12;
  c.lineWidth = storm ? 1.3 : 1; c.lineCap = 'round';
  c.strokeStyle = storm ? 'rgba(205,220,245,.6)' : 'rgba(205,220,245,.45)';
  c.beginPath();
  rain.drops.forEach(d => {
    c.moveTo(d.x, d.y); c.lineTo(d.x - d.len * wind, d.y + d.len);
    d.y += d.v; d.x -= d.v * wind;
    if (d.y > rain.h + 10 || d.x < -40) Object.assign(d, newDrop(false));
  });
  c.stroke();
  requestAnimationFrame(rainFrame);
}

// lightning in a storm
let lightTimer = null;
function boltPath() {
  let x = R(50, 250), y = 0;
  const pts = [`${fx(x)},0`];
  while (y < 250) { y += R(24, 44); x += R(-22, 22); pts.push(`${fx(x)},${fx(y)}`); }
  return pts.join(' ');
}
function strike() {
  const f = $('.glass .flash'), b = $('.glass .bolt');
  if (!f || !b) return;
  b.innerHTML = `<polyline points='${boltPath()}' fill='none' stroke='#fff' stroke-width='2.6' stroke-linejoin='round'/><polyline points='${boltPath()}' fill='none' stroke='#cfe0ff' stroke-width='1.4' opacity='.7'/>`;
  b.style.opacity = '1';
  f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
  setTimeout(() => { b.style.opacity = '0'; }, 350);
  if (ambId !== 'off') setTimeout(thunder, R(700, 2400));
}
function scheduleLightning() {
  clearTimeout(lightTimer);
  if (weather !== 'storm') return;
  lightTimer = setTimeout(() => { strike(); scheduleLightning(); }, R(4000, 11000));
}
function applyWeather(w, fromUser) {
  weather = w;
  document.body.dataset.weather = w;
  try { localStorage.setItem('quiet-hours:wx', w); } catch (e) {}
  rainSetup();
  scheduleLightning();
  const scr = $('.laptop .scr');
  if (scr) scr.textContent = w === 'storm' ? '⛈' : w === 'light' ? '🌧' : '♪';
  if (fromUser && w !== 'clear' && ambId === 'off') setAmbient(w === 'storm' ? 'heavy' : 'light');
}

