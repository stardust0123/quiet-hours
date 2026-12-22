// Pomodoro timer and focus time
// ---------- pomodoro ----------
const fmtTime = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
function pomoLeft() { return pomo.endAt ? Math.max(0, Math.ceil((pomo.endAt - Date.now()) / 1000)) : pomo.left; }
function pomoRender() {
  const t = fmtTime(pomoLeft()), el = $('#pomoTime');
  el.textContent = t; el.classList.toggle('long', t.length > 5);
  $('#pomo').title = 'Pomodoro: click to start or pause, double-click to reset. Focused this week: ' + fmtDur(weekSeconds(0)) + ', this month: ' + fmtDur(monthSeconds(0));
}
function pomoTick() {
  if (!pomo.endAt) return;
  pomoCredit();
  if (pomoLeft() <= 0) { pomo.endAt = null; pomoLast = 0; pomo.left = pomoLen * 60; pomoDone(); scheduleSync(); return; }
  pomoRender();
}
function pomoToggle() {
  if (pomo.endAt) { pomoCredit(); pomo.left = pomoLeft(); pomo.endAt = null; pomoLast = 0; scheduleSync(); }
  else { if (pomo.left <= 0) pomo.left = pomoLen * 60; pomo.endAt = Date.now() + pomo.left * 1000; pomoLast = Date.now(); }
  pomoRender();
}
function pomoReset() { pomoCredit(); pomo.endAt = null; pomoLast = 0; pomo.left = pomoLen * 60; pomoRender(); scheduleSync(); }
function pomoAdj(d) {
  if (pomo.endAt) return;
  pomoLen = Math.max(5, Math.min(120, pomoLen + d));
  pomo.left = pomoLen * 60;
  try { localStorage.setItem('quiet-hours:pomo', pomoLen); } catch (e) {}
  pomoRender();
}
function pomoDone() {
  $('#pomoTime').textContent = 'Break';
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    const o = ac.createOscillator(); o.frequency.value = 660; o.connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.6);
  } catch (e) {}
  setTimeout(pomoRender, 2500);
}
$('#pomo').onclick = pomoToggle;
$('#pomo').ondblclick = pomoReset;
$('#pMinus').onclick = e => { e.stopPropagation(); pomoAdj(-5); };
$('#pPlus').onclick = e => { e.stopPropagation(); pomoAdj(5); };
$('#pMinus').ondblclick = $('#pPlus').ondblclick = e => e.stopPropagation();
// click FOCUS: the desk comes to the middle of the screen, bigger
function toggleFocus(on) { if (on) fitDesk(); document.body.classList.toggle('focus', on); fitDesk(); setTimeout(rainSetup, 30); setTimeout(rainSetup, 650); }
$('.timer-tag').onclick = e => { e.stopPropagation(); toggleFocus(!document.body.classList.contains('focus')); };
$('.timer-tag').ondblclick = e => e.stopPropagation();
$('#focusBack').onclick = () => toggleFocus(false);
// ---------- focus time: how long the timer has been running, kept per day ----------
const APP_VERSION = '1.4.2';
let focus = {}, focusOk = true, pomoLast = 0, focusT = null, prefsFailUntil = 0;
const isoOf = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
function focusAdd(sec) {
  if (!(sec > 0)) return;
  const k = todayISO();
  focus[k] = (focus[k] || 0) + sec;
  if (!focusT) focusT = setTimeout(() => { focusT = null; scheduleSync(); }, 30000);
}
// adds the time since the last check; a long gap (computer asleep) is not counted
function pomoCredit() {
  if (!pomo.endAt) { pomoLast = 0; return; }
  const now = Math.min(Date.now(), pomo.endAt);
  if (pomoLast) { const gap = now - pomoLast; if (gap > 0 && gap < 120000) focusAdd(gap / 1000); }
  pomoLast = now;
}
function weekDays(off) {
  const d = new Date(); d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + (off || 0) * 7);
  return Array.from({ length: 7 }, (_, i) => { const x = new Date(d); x.setDate(d.getDate() + i); return isoOf(x); });
}
const weekSeconds = off => weekDays(off).reduce((a, k) => a + (focus[k] || 0), 0);
function fmtDur(sec) {
  const m = Math.round(sec / 60);
  return Math.floor(m / 60) + ' H ' + (m % 60) + ' M';
}
function monthSeconds(off) {
  const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + (off || 0));
  const pre = isoOf(d).slice(0, 7);
  return Object.keys(focus).reduce((a, k) => a + (k.slice(0, 7) === pre ? focus[k] || 0 : 0), 0);
}
function paintFocus() {
  const box = $('#focusBox'); if (!box) return;
  const days = weekDays(0), today = todayISO();
  const total = days.reduce((a, k) => a + (focus[k] || 0), 0);
  const passed = days.filter(k => k <= today).length || 1;
  const kpi = (v, l) => `<div class="stat"><b>${fmtDur(v)}</b><span>${l}</span></div>`;
  box.innerHTML = `<div class="stats">
      ${kpi(focus[today] || 0, 'today')}
      ${kpi(total, 'this week')}
      ${kpi(monthSeconds(0), 'this month')}
      ${kpi(total / passed, 'daily average (week)')}
      ${kpi(weekSeconds(-1), 'last week')}
      ${kpi(monthSeconds(-1), 'last month')}
    </div>
    ${focusOk ? '' : '<p class="muted">Focus time cannot be saved yet. Run quiet-hours-supabase-focus.sql in Supabase, then reload.</p>'}`;
}
document.addEventListener('visibilitychange', () => { if (document.hidden) scheduleSync(); });
$('#pomo').onkeydown = e => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pomoToggle(); } };

