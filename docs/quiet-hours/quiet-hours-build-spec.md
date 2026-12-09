# Quiet Hours: what the real app needs

Taken from the current prototype (single HTML page, data kept in the browser). Use this as the checklist for building the real version with accounts.

## 1. Flow on first open
1. App opens, checks for a signed-in session.
2. No session: show only the full-screen sign-in screen. Load nothing else, no data, no music.
3. Session found: load that person's data, then show the room.
4. Sign out: clear the session and return to the sign-in screen.

Accounts are invite-only. An admin invites people from the account service's admin screen (or a small admin page). Public sign-up must be switched off on the server, not only greyed out in the page.

## 2. Screens

| Screen | What it holds |
|---|---|
| Sign in | Email, password, error message. Sign-up tab visible but disabled with the note "Sign-up is closed, accounts are created by invitation". |
| Accept invite / set password | Opened from the invitation email link. Sets the first password. |
| Forgot / reset password | Email field, then a reset link. Needed once real accounts exist. |
| Room (home) | Film shelf, book shelf (with journal notebook and plant row), window view, desk with lamp, pomodoro, open book, laptop, add (+) button, account button. |
| Add / edit item | Type (book or film), title, author or director, pages or runtime, status, date, stars 0 to 5, notes, spine pattern, spine colour, text colour, live preview, delete. |
| Item detail | Cover, status, started or finished date, stars (editable), notes (editable), mark as read or watched, edit, delete. |
| Music (laptop) | Weather (clear, light rain, storm), ambient sound and its volume, YouTube link or playlist box, loop, shuffle, music volume, saved links, stop. |
| Corner music pill | Playing label, pause and play, next (playlists only), stop. Audio only. |
| Journal | Date, entry text, past entries list, edit, delete, new entry. |
| Settings | Default spine style for books and films, plant garden preview, export backup (JSON). |
| Library (profile icon) | Stats, search, filter by type and status, table of all items. |
| Monthly report | Month picker, picture with month, top notes, books and films on shelf rows. Download PNG, copy PNG, copy SVG. |
| Account | Signed-in email, sign out. |
| Focus mode | Window and desk enlarged in the centre (display only, no data). |

## 3. Data (per person)

**profile** (one row per user)
- user_id (from the account service), email, display_name
- first_use_date (decides when plants are gifted: one on the 1st of each month after this date, 12 at most, resets each January)
- preferences: pomodoro_minutes (5 to 60, default 25), weather (clear, light, storm), ambient_volume (0 to 1), music_volume (0 to 100), music_loop (true or false), music_shuffle (true or false), default_book_style, default_film_style

**items** (books and films)
- id, user_id
- type: book or film
- title (required), creator (author or director)
- status: now (reading or watching) or done (read or watched)
- stars: 0 to 5
- length: pages for books, minutes for films
- date: started date while in progress, finished date when done (the monthly report uses this)
- notes (free text)
- spine style: books classic, minimal, bold, pastel, plain, frame, band, stripes, dots, photo, script. Films stripe, sticker, neon, mono.
- color (spine or label colour), text_color (empty means automatic)
- created_at, updated_at

**music_links** (up to 12 per user, newest first)
- id, user_id, video_id (can be empty), playlist_id (can be empty), label
- at least one of video_id or playlist_id is required

**journal_entries**
- id, user_id, date, text, created_at, updated_at

**Not stored (derived or temporary):** plant count (worked out from first_use_date), current ambient sound choice, which view is outside the window, pomodoro running state, focus mode.

## 4. Rules the server must enforce
- Every row belongs to one user, and a user can only read and change their own rows.
- Sign-up is closed. Only invited emails can create an account.
- Titles, notes and journal text are plain text and must be escaped when shown.
- Passwords are handled only by the account service, never stored or logged by the app.
- Export (JSON backup) returns the person's items, journal, music links and profile.
- Optional: delete my account and all my data.

## 5. Moving from the prototype
- On first sign-in, offer to import the data currently saved in the browser (items, journal, music links, settings, first-use date) into the account, once, then clear the local copy.
- Replace the browser saving functions with reads and writes to the database. The page already has one place that saves everything and one place that loads it.
- Plug the account service into the three functions in the page: sign in, sign up, sign out. Set `connected` to true, which also removes the "Skip for now (design preview only)" link.

## 6. Decisions still open
- Which account service (Supabase, Firebase, Clerk or another).
- Whether admins invite people one by one or in bulk.
- Whether to add forgot-password, delete-account and a sign-in-with-Google option.
