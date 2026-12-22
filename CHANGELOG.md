# Changelog

## v1.4.2
- Rain sounds (Light rain, Heavy rain) rebuilt: soft pink noise plus many tiny random drops, different in each ear, with a slow swell. The old sound was plain white noise, which sounds like TV static.

## v1.4.1
- Project layout: index.html split into css/ and js/ files, SQL moved to supabase/, added package.json (npm run dev) and netlify.toml. No change in behaviour.

## v1.4.0
- Reader: full screen is now a blurred glass over the room (rain and window still visible). New "Side by side" layout covers only the shelf side so the window and desk stay beside the book. Choice is remembered.

## v1.3.1
- Monthly report PNG: the month circle stays round (the image was stretched to a fixed size).

## v1.3.0
- PDF reader: click the open book on the desk to open a full-screen reading room. Upload PDFs, read them as a flip book in 1 page or 2 page mode, resume where you stopped, keep several PDFs (kept on this device only).
- New KPI in the Library: pages read (PDF reader). Reader books are not tracked on the shelf.

## v1.2.2
- Add form title is "Add to shelf"; films show "Cassette colour".
- Focus mode keeps the normal window and desk size and only centres them.
- Clear message when the encryption SQL has not been run.

## v1.2.1
- Focus time: removed the bar chart, times now show as "0 H 0 M", added this month and last month totals, more space above the search bar.

## v1.2 (10 Dec 2026)
- Focus time tracker: the timer's running time is counted per day. Profile > Focus time shows this week's total, today, daily average, last week, and a Monday to Sunday bar chart. Hovering the timer shows the week's total.
- Pomodoro length can now be set up to 120 minutes (was 60).
- Version shown in Settings.
- Database: run `docs/quiet-hours/quiet-hours-supabase-focus.sql` (adds the focus_days table and raises the pomodoro limit to 120).
- A settings save that fails no longer blocks saving books, journal and music.

## v1.1
- Playlists, song names, pause and continue.

## v1.0
- Accounts (invitation only), encryption of notes and journal, monthly report with shelves.
