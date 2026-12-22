// Items, settings and saving in the browser
// ---------- data ----------
let items = [], settings = { bookStyle: 'classic', filmStyle: 'stripe' }, music = [];
let shelf = 'book';
let libFilter = { type: 'all', status: 'all', q: '' };
let pomoLen = 25;
try { pomoLen = +localStorage.getItem('quiet-hours:pomo') || 25; } catch (e) {}
let pomo = { left: pomoLen * 60, endAt: null };

function seed() {
  return [
    { id: uid(), type: 'book', title: 'Brave New World', creator: 'Aldous Huxley', status: 'done', stars: 4, len: 322, date: '2026-11-20', notes: 'Still uncomfortably relevant.', spine: 'classic', color: '#2f4858' },
    { id: uid(), type: 'book', title: 'Piranesi', creator: 'Susanna Clarke', status: 'now', stars: 0, len: 245, date: '2026-12-02', notes: '', spine: 'minimal', color: '#a8c686' },
    { id: uid(), type: 'film', title: 'Perfect Days', creator: 'Wim Wenders', status: 'done', stars: 5, len: 124, date: '2026-12-01', notes: 'Slow, and that was the point.', spine: 'stripe', color: '#ffd60a' },
    { id: uid(), type: 'film', title: 'Past Lives', creator: 'Celine Song', status: 'done', stars: 4, len: 106, date: '2026-11-08', notes: '', spine: 'sticker', color: '#ff4d8d' }
  ];
}
// data lives in the account (Supabase), not in the browser
function loadAll() { items = []; music = []; }
function persist() { scheduleSync(); }

