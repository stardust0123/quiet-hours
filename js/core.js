// Shortcuts, colour lists and small helpers used everywhere
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const KEY = 'quiet-hours:items', SKEY = 'quiet-hours:settings', MKEY = 'quiet-hours:music';
const PAL = {
  book: ['#2f4858','#7a2e2e','#c8553d','#e9c46a','#2a9d8f','#1d3557','#a8c686','#f4a261','#6d597a','#ddd6c1','#f6f3ea','#141414','#d7263d','#5b1a22','#8d8f91','#e8c1c5'],
  film: ['#ff4d8d','#ffd60a','#4cc9f0','#80ed99','#b5179e','#ff9f1c','#f7f7f2','#ff3b30']
};
const STYLES = {
  book: [['classic','Classic'],['minimal','Label'],['bold','Bold'],['pastel','Soft'],['plain','Plain'],['frame','Frame'],['band','Band'],['stripes','Stripes'],['dots','Dots'],['photo','Photo'],['script','Script']],
  film: [['stripe','Stripe'],['sticker','Sticker'],['neon','Neon'],['mono','Mono']]
};
const AUTH = ['plain', 'frame', 'band', 'photo', 'script'];
const TEXTC = ['#1c1c1e', '#ffffff', '#d7263d', '#e9c46a', '#c8a15a', '#2a9d8f', '#1d3557', '#ff7aa8'];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const trunc = (s, n) => { s = s || ''; return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const uid = () => {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
  const h = [...b].map(x => x.toString(16).padStart(2, '0')).join('');
  return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
};
const todayISO = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const fmtDate = s => s ? new Date(s + 'T00:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const textColor = hex => {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0,2),16), g = parseInt(h.slice(2,4),16), b = parseInt(h.slice(4,6),16);
  return (r*299 + g*587 + b*114) / 1000 > 165 ? '#1c1c1e' : '#fff';
};
const titleLines = it => Math.min(3, Math.max(1, Math.ceil((it.title || '').length / 17)));
const bookW = it => Math.max(Math.min(60, Math.max(26, Math.round((+it.len || 240) / 9))), 14 + titleLines(it) * 15);
const spineW = it => it.type === 'book' ? bookW(it) : 30;
const byDateDesc = (a, b) => (b.date || '').localeCompare(a.date || '');
const starsHTML = n => [1,2,3,4,5].map(i => `<span data-s="${i}" class="${i <= n ? 'on' : ''}">★</span>`).join('');
const statusLabel = i => i.type === 'book' ? (i.status === 'done' ? 'Read' : 'Reading') : (i.status === 'done' ? 'Watched' : 'Watching');

