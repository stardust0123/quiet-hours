# Quiet Hours

**Live app:** https://deft-vacherin-31e9a9.netlify.app/

Quiet Hours is a personal reading, watching and journalling room. You line up the books you read and films you watch on shelves, keep a dated journal, play background sounds and music, and get a monthly picture of what you finished. It is built to feel calm: a window, a desk with a lamp, and a plant that grows as you keep the habit.

> **Access:** accounts are invite-only. If you want to try the app and don't have an account, contact the owner, or look at the screenshots below to see what it does.

## What you can see in the app

### Your room

![The room: a film shelf and book shelf, a window view that follows the weather, and a desk with a lamp, notebook, laptop player and focus timer](docs/screenshots/room.png)

- **Films and books** are shown as spines on two shelves. Each shelf has "watching or reading" and "watched or read" rows, with a count of items in progress and finished.
- **Spines** have their own styles and colours, and show the title and stars.
- **The window** shows the weather outside (clear, light rain or storm), which also changes the mood of the room.
- **The desk** has a focus timer, a journal notebook and a laptop that opens the music player.
- **The plant row** holds plants that you earn over time as you keep reading and watching.

### Monthly report

![Monthly report for December 2026, showing the month, the top-rated item with a quote, and the book and film shelves for that month](docs/screenshots/monthly-report.png)

Pick a month and see what you finished: the month, your top-rated item with its note, and the shelves of books and films from that month. Each report can be downloaded or copied as an image (planned for a later release).

### Music and ambient sound

![Music dialog with tabs for Songs, Playlists and Sounds, a weather selector, and ambient sound samples with a volume slider](docs/screenshots/music-sounds.png)

- **Songs and playlists:** save YouTube links and play them from a small player that stays on screen while you work.
- **Sounds:** choose the weather outside (clear, light rain, storm) and an ambient sample (light rain, heavy rain, wind, brown noise) with its own volume.

## Features

| Area | What it does |
|---|---|
| Room | Shelves for books and films, with status, stars and spine style |
| Items | Add, edit, delete, mark as read or watched, rate 0 to 5 stars |
| Journal | Dated entries, newest first |
| Music | Save up to 12 links, play them from a corner player, loop and shuffle |
| Sounds | Weather outside and ambient samples with volume control |
| Focus | Pomodoro timer and a focus mode that enlarges the desk |
| Report | Monthly summary of what you finished |
| Account | Sign-in with invitations, password reset, sign out (in progress) |
| Export | Download a JSON backup of your data (planned) |

## Try it

1. Open https://deft-vacherin-31e9a9.netlify.app/.
2. If you're asked to sign in, use your invitation. If you don't have one, ask the owner or look at the screenshots above.
3. Click the **+** button to add a book or film, then drag around the room to see the desk and window.

## Project documentation

The app itself is `index.html` in the repo root. The planning documents are in `docs/quiet-hours/`:

| Document | What it covers |
|---|---|
| `01-requirements-breakdown.md` | Epics, user stories, sprint plan, gaps and open decisions |
| `02-project-charter.md` | Objectives, scope, milestones, risks |
| `03-brd.md` | Business requirements and rules |
| `04-user-flows-bpmn.md` | User flows and process diagrams |
| `05-srs.md` | Software requirements, data model, sequence and state diagrams |
| `quiet-hours-build-spec.md` | Checklist from the prototype for the account-backed version |

Start with `05-srs.md` for how the system is meant to work.

## Database setup

The database uses Supabase. Run these in the SQL editor, in this order:

1. `docs/quiet-hours/quiet-hours-supabase.sql`
2. `docs/quiet-hours/quiet-hours-supabase-playlists.sql`
3. `docs/quiet-hours/quiet-hours-supabase-encryption.sql` (only if the passphrase feature is approved, see DEC-01)

Then, in the Supabase project settings, turn off public sign-up. Accounts are created by invitation only. This setting is not in the SQL and must be checked by hand.

## Status

The app is in `index.html` and is live at the link above. It is connected to Supabase. The planning set is v0.1 (9 Dec 2026), with build work in Sprint 1 (14 to 25 Dec 2026).

## Open decisions

- **DEC-01:** Passphrase encryption for notes and journal? A forgotten passphrase means lost data.
- **DEC-02:** Account service (assumed Supabase Auth).
- **DEC-05:** Are there prototype users whose data must be imported?

## Contact

Owner: stardust0123
