// Start of the app (runs last)
// ---------- start ----------
loadAll();
try { firstUse = localStorage.getItem('quiet-hours:first') || ''; if (!firstUse) { firstUse = todayISO(); localStorage.setItem('quiet-hours:first', firstUse); } } catch (e) { firstUse = todayISO(); }
persist();
fitDesk();
render();
lightLoop();
viewKind = pick(VIEWS);
makeView(viewKind);
requestAnimationFrame(parallax);
setInterval(nextView, 45000);
$('.window').title = 'Click to look somewhere else';
$('.window').addEventListener('click', nextView);
$('.glass').insertAdjacentHTML('beforeend', `<div class="gloom"></div><svg class="bolt" viewBox="0 0 300 400" preserveAspectRatio="xMidYMax slice"></svg><canvas id="rainCv"></canvas><div class="flash"></div>`);
applyWeather(weather, false);
$('#ytStop').onclick = stopYT;
$('#ytPP').onclick = ytTogglePause;
$('#ytPrev').onclick = ytPrev;
$('#ytNext').onclick = () => ytNext(false);
document.addEventListener('click', e => { if (e.target.closest('#nbBtn')) openJournal(); });
pomoRender();
setInterval(pomoTick, 1000);
$('#authBtn').onclick = () => openAuth('in');
setInterval(() => { if (sess && loaded) syncPrefs().catch(() => {}); }, 4000);
boot();
