# Quiet Hours

A personal room for books, films, a journal, music and a PDF reader. The **front end** is plain HTML, CSS and JavaScript (no build step). The **back end** is Supabase (sign-in and database). Hosting is Netlify.

## Folder layout

```
index.html          Page markup (the room, panels, gate). Loads the files below in order.
css/                Styles
  base.css            page basics, top bar
  room.css            wall, shelves, spines, window, desk
  overlays.css        lamp-off darkness, sign-in gate, sheets, library panel
  reader.css          PDF reader
js/                 Behaviour. Plain scripts, loaded in the order listed in index.html
  config.js           Supabase address and public key (edit this for a test project)
  core.js             small helpers and colour lists
  data.js             items, settings, saving in the browser
  shelves.js          spines and shelf drawing
  items.js            add / edit form, item details
  lamp.js             desk lamp
  timer.js            pomodoro (5 to 120 min) and focus time
  music.js            YouTube audio, songs, playlists, sounds
  library.js          library panel and monthly report
  settings.js         settings and button wiring
  view.js             window view and plant garden
  weather.js          weather and ambient sound
  journal.js          corner music player and journal
  auth.js             sign in and saving to Supabase
  encryption.js       encrypting notes and journal
  reader.js           PDF flip book reader
  start.js            starts the app (keep last)
supabase/           Database setup, run in this order in the Supabase SQL editor
  01-base.sql  02-playlists.sql  03-encryption.sql  04-focus.sql
docs/quiet-hours/   Planning documents
netlify.toml        Netlify settings (publish this folder, no build)
package.json        `npm run dev` starts a local server
CHANGELOG.md        What changed in each version
```

The scripts share one global scope, so a function defined in one file can be used in another. Keep the order in `index.html`, and keep `start.js` last.

## Run it on your computer

1. Install Node.js (LTS) and VS Code.
2. In the project folder: `npm install` (once), then `npm run dev`.
3. Open http://localhost:3000. Do not open `index.html` by double-clicking, sign-in would not work.
4. In Supabase, Authentication, URL Configuration, add `http://localhost:3000` to Redirect URLs so invite and reset emails come back to your computer.

Using a separate Supabase project for testing keeps real data safe: run the four files in `supabase/` on it, then put its address and publishable key in `js/config.js`. Change them back before you deploy.

## Deploy to Netlify

- **From Git:** Netlify, Add new site, Import from Git, pick this repo and branch. Leave Build command empty, Publish directory `.` (already in `netlify.toml`). Each push to that branch publishes.
- **From the command line:** `npm i -g netlify-cli`, `netlify login`, `netlify link`, then `netlify deploy` for a preview or `netlify deploy --prod` for the live site.

## Notes

- Only the public Supabase address and publishable key belong in the code. Never put a `service_role` or secret key in any file.
- PDFs added in the reader stay in the browser (IndexedDB) and are not uploaded.
- Add the Netlify address to Supabase, Authentication, URL Configuration (Site URL and Redirect URLs).
