# Quiet Hours: Requirements Breakdown

Version 0.1 · 9 Dec 2026 · Status: draft for review
Sources: `quiet-hours-build-spec.md`, `quiet-hours-supabase.sql`, `quiet-hours-supabase-playlists.sql`, `quiet-hours-supabase-encryption.sql`

This document turns the build spec into epics, user stories and a sprint split. It is the input for the charter, BRD, user flows and SRS.

## 1. Planning assumptions

| Item | Assumption | Confirm by |
|---|---|---|
| Sprint 1 | Mon 14 Dec to Fri 25 Dec 2026 (9 working days, 25 Dec treated as a day off) | Team, 10 Dec |
| Sprint 2 | Mon 28 Dec 2026 to Fri 8 Jan 2027 | Team, 10 Dec |
| Account service | Supabase Auth (the SQL files are written for Supabase) | Decision DEC-02 |
| Invitations | Sent one by one from the Supabase dashboard at launch; bulk invites later | DEC-03 |
| Team | 1 full-stack developer, 1 designer or front-end reviewer (part time), 1 QA (part time), BA as product owner | Sponsor |

## 2. Epics

| ID | Epic | Goal | Priority |
|---|---|---|---|
| EP-01 | Access and accounts | Only invited people get in, and each person has a private account | Must |
| EP-02 | Room and items | Add, edit, rate and finish books and films on the shelves | Must |
| EP-03 | Journal | Write and revisit dated entries | Must |
| EP-04 | Music | Save links and play them from the corner pill | Must |
| EP-05 | Preferences | Save settings to the account instead of the browser | Must |
| EP-06 | Playlists | Group saved songs into ordered playlists | Should |
| EP-07 | Library and report | Search, filter, stats and monthly report | Should |
| EP-08 | Data portability | Import browser data once, export JSON backup | Must (launch) |
| EP-09 | Account management | Forgot password, delete account | Must (reset) / Could (delete) |
| EP-10 | Private content (optional) | Passphrase encryption for notes and journal | Pending DEC-01 |
| EP-11 | Focus and pomodoro | Timer, focus mode, display-only features | Could |

## 3. User stories

Priority uses MoSCoW. Sprint column shows the target sprint (S1 or S2) or Later.

### EP-01 Access and accounts

| ID | Story | Acceptance criteria (summary) | Priority | Sprint |
|---|---|---|---|---|
| US-01 | As a visitor, I want to see only a sign-in screen, so that no data or music loads for people who are not invited. | With no session, only the sign-in screen renders; no data requests are sent. | Must | S1 |
| US-02 | As a member, I want to sign in with email and password, so that I reach my room. | Correct credentials load my data; wrong credentials show an error and load nothing. | Must | S1 |
| US-03 | As a member, I want to sign out, so that the next person on this device cannot see my room. | Session is cleared, in-page data is removed, and the sign-in screen returns. | Must | S1 |
| US-04 | As the owner, I want public sign-up switched off on the server, so that only invited emails can create accounts. | A direct API sign-up call is rejected; the sign-up tab is disabled in the page. | Must | S1 |
| US-05 | As an invited person, I want to open the invitation link and set my password, so that I can join. | Link leads to a set-password screen; after setting it I am signed in. | Must | S1 |
| US-06 | As a member, I want a reset link when I forget my password, so that I can get back in. | Email field sends a reset link; the link lets me set a new password. | Must | S2 |
| US-07 | As a visitor, I want the sign-up tab visible but disabled with a note, so that I know why I cannot register. | Tab is disabled and shows "Sign-up is closed, accounts are created by invitation". | Should | S1 |
| US-08 | As a member, I want to stay signed in on reload, so that I do not sign in every visit. | Session survives reload until sign-out or expiry. | Must | S1 |

### EP-02 Room and items

| ID | Story | Acceptance criteria (summary) | Priority | Sprint |
|---|---|---|---|---|
| US-10 | As a member, I want to add a book or film with its details, so that it appears on my shelf. | Title is required; type, creator, status, length, date, stars, notes and spine fields are saved. | Must | S1 |
| US-11 | As a member, I want to edit an item, so that I can fix or update it. | Changes save and show on the shelf and detail view. | Must | S1 |
| US-12 | As a member, I want to delete an item after confirming, so that I do not remove things by accident. | Confirmation step appears; deleted rows are gone for this user only. | Must | S1 |
| US-13 | As a member, I want to mark an item done, so that its finished date is recorded. | Status becomes done; date changes to the finished date. | Must | S1 |
| US-14 | As a member, I want to rate an item from 0 to 5 stars, so that I can remember how I felt about it. | Stars save from the detail view; value stays between 0 and 5. | Must | S1 |
| US-15 | As a member, I want to see a live spine preview while editing, so that I can choose a look before saving. | Preview updates as style and colours change. | Should | S2 |
| US-16 | As a member, I want new items to use my default spine style, so that I do not pick a style each time. | Default from preferences is pre-selected for new books or films. | Should | S2 |

### EP-03 Journal

| ID | Story | Acceptance criteria (summary) | Priority | Sprint |
|---|---|---|---|---|
| US-30 | As a member, I want to write a dated journal entry, so that I can record my day. | Entry needs text; date defaults to today; saved entry appears in the list. | Must | S1 |
| US-31 | As a member, I want to see, edit and delete past entries newest first, so that I can revisit them. | List ordered by date descending; edit and delete work with confirmation for delete. | Must | S1 |

### EP-04 Music

| ID | Story | Acceptance criteria (summary) | Priority | Sprint |
|---|---|---|---|---|
| US-40 | As a member, I want to save up to 12 YouTube video or playlist links with a label, so that I can reuse them. | Needs a video ID or playlist ID; the 13th save is refused with a message; newest first. | Must | S1 |
| US-41 | As a member, I want to play a saved link from the corner pill and pause, resume or stop it. | Audio plays; pill shows the label and controls; stop clears the player. | Must | S1 |
| US-42 | As a member, I want loop and shuffle settings to be remembered, so that I do not reset them. | Loop and shuffle values save to my profile and apply on next sign-in. | Should | S1 |
| US-43 | As a member, I want to build playlists from my saved songs and order them, so that I can play sets in sequence. | Playlist has a name and ordered song list; next button works on playlists only. | Should | S2 |
| US-44 | As a member, I want weather, ambient sound and volumes remembered, so that my room sounds the same each visit. | Values save and restore on load. | Should | S2 |

### EP-05 Preferences

| ID | Story | Acceptance criteria (summary) | Priority | Sprint |
|---|---|---|---|---|
| US-50 | As a member, I want my preferences saved to my account, so that they follow me across devices. | Pomodoro length (5 to 60, default 25), weather, volumes and defaults save to profile and reload. | Must | S1 |
| US-51 | As a member, I want to choose default spine styles for books and films in Settings. | Two defaults saved; used by US-16. | Should | S2 |
| US-52 | As a member, I want to see my plant garden, so that I can see how long I have been reading and watching. | Plant count derived from first-use date using rule in DEC-04. | Should | S2 |

### EP-06 Playlists

| ID | Story | Acceptance criteria (summary) | Priority | Sprint |
|---|---|---|---|---|
| US-60 | As a member, I want to create, rename and delete playlists, so that I can organise my music. | Name is required; delete asks for confirmation; playlist list updates. | Should | S2 |
| US-61 | As a member, I want to add and reorder saved songs in a playlist, so that the order is kept. | Order is stored in `song_ids`; reorder persists after reload. | Should | S2 |

### EP-07 Library and report

| ID | Story | Acceptance criteria (summary) | Priority | Sprint |
|---|---|---|---|---|
| US-70 | As a member, I want to search and filter my items by type and status, so that I can find things quickly. | Search matches title and creator; filters combine. | Should | S2 |
| US-71 | As a member, I want a library table with stats, so that I can see totals at a glance. | Table lists all items; stats show counts for the current filter. | Should | S2 |
| US-72 | As a member, I want a monthly report for a chosen month, so that I can see what I finished. | Month picker; report shows top notes and shelves for that month. | Should | S2 |
| US-73 | As a member, I want to download or copy the report as PNG or SVG. | Each export produces a file or clipboard image. | Could | Later |

### EP-08 Data portability

| ID | Story | Acceptance criteria (summary) | Priority | Sprint |
|---|---|---|---|---|
| US-80 | As a member, I want to export all my data as a JSON backup, so that I own a copy. | File includes profile, items, journal, music links and playlists (see gap G-03). | Must | S2 |
| US-81 | As a member who used the browser prototype, I want to import my saved data once, so that nothing is lost. | Offered once on first sign-in; data written to my account; local copy cleared after success. | Should (Must if DEC-05 = yes) | S2 |

### EP-09 Account management

| ID | Story | Acceptance criteria (summary) | Priority | Sprint |
|---|---|---|---|---|
| US-90 | As a member, I want to delete my account and all my data, so that I can leave. | Two-step confirmation; all rows removed by cascade; auth user deleted. | Could | Later |

### EP-10 Private content (optional, pending DEC-01)

| ID | Story | Acceptance criteria (summary) | Priority | Sprint |
|---|---|---|---|---|
| US-95 | As a member, I want to set a passphrase so that notes and journal text are stored scrambled. | Passphrase check passes on re-entry; wrong passphrase blocks reading. | Pending | S1 if approved, else dropped |

Note: if DEC-01 is yes, US-10 (notes), US-30 (journal) and US-80 (export) change. See gap G-08.

### EP-11 Focus and pomodoro

| ID | Story | Acceptance criteria (summary) | Priority | Sprint |
|---|---|---|---|---|
| US-11X | As a member, I want a pomodoro timer and a focus mode, so that I can work with the room in view. | Timer uses saved length; focus mode enlarges window and desk; nothing stored except the length. | Could | Later |

## 4. Sprint split

**Sprint 1 goal:** An invited person can sign in, see only their own room, and add, edit and finish items, write journal entries, save music links and keep preferences on the server.

| Bucket | Stories | Points (est.) |
|---|---|---|
| Must in S1 | US-01, 02, 03, 04, 05, 08, 10, 11, 12, 13, 14, 30, 31, 40, 41, 50 | 55 |
| Should in S1 | US-07, US-42 | 5 |
| Total S1 | | 60 |

Capacity assumed at about 45 to 50 points for 9 working days. Two options if the sprint runs short, agreed with the sponsor:

1. Drop US-42 and US-07 first.
2. If US-05 (invitation set-password screen) is still open on 22 Dec, invite only the team and first pilot users by dashboard-created accounts, and move the screen to S2.

**Sprint 2 goal:** Password reset, playlists, library and report, export, and the browser import, so the app is ready for a pilot.

| Bucket | Stories | Points (est.) |
|---|---|---|
| Must in S2 | US-06, US-80 | 13 |
| Should in S2 | US-15, 16, 43, 44, 51, 52, 60, 61, 70, 71, 72, 81 | 40 |
| Total S2 | | 53 |

Later: US-73, US-90, US-11X, and EP-10 if approved late.

## 5. Gaps found while reading the SQL against the spec

| ID | Gap | Impact | Proposed fix | Owner |
|---|---|---|---|---|
| G-01 | The 12-link limit on music links is in the spec but not in the SQL. | Users can exceed 12 links. | Add a check in the app and a trigger in the database. | Dev |
| G-02 | Spine style values (books and films) are not checked in SQL. | Invalid styles can be saved. | Add a check constraint for each type. | Dev |
| G-03 | Export list in the spec leaves out playlists, and it does not say what happens to encrypted text. | Backup is incomplete. | Add playlists to export; decide on ciphertext export (DEC-01). | BA |
| G-04 | Closing public sign-up is a Supabase project setting, not part of the SQL. | Someone could create an account without an invite. | Add it to the deployment checklist and test it (US-04). | Dev, QA |
| G-05 | `handle_new_user` creates a profile for any new auth user. | Safe only while sign-up is closed. | Keep as is; covered by G-04 test. | Dev |
| G-06 | `first_use_date` defaults to the day of account creation. | Imported users lose their real first-use date and plant count. | On import, copy the prototype first-use date (US-81). | Dev |
| G-07 | The rule for when an item moves from "started" to "finished" date is in the spec but not in the database. | Wrong dates in the monthly report. | App sets `item_date` on the status change. | Dev |
| G-08 | If encryption is approved, existing plaintext notes and journal rows must be encrypted at import, which needs the passphrase at that time. | Import flow gets a new step. | Specify the flow before S2 (DEC-01). | BA, Dev |
| G-09 | Deleting a saved link leaves its ID in any playlist `song_ids` list. | Broken playlist entries. | Remove the ID from playlists when a link is deleted (trigger or app). | Dev |
| G-10 | The spec says spine styles for films are stripe, sticker, neon and mono, but the SQL default for films is stripe and there is no check. | Same as G-02. | Covered by G-02. | Dev |

## 6. Open decisions log

| ID | Decision | Options | Recommendation | Needed by | Owner |
|---|---|---|---|---|---|
| DEC-01 | Encrypt notes and journal with a passphrase? | Yes / No | Decide before S1 day 3. If yes: lost passphrase means lost data, so the reset flow cannot recover it. Tell users clearly. | Tue 15 Dec | Sponsor |
| DEC-02 | Which account service? | Supabase Auth / Firebase / Clerk | Supabase Auth, since the SQL is written for it. | Mon 14 Dec | Sponsor |
| DEC-03 | Invite one by one or in bulk? | One by one / Bulk | One by one for launch. | Mon 14 Dec | Sponsor |
| DEC-04 | Plant rule: does the first-use month count, and does the count reset each January or keep running? | Test cases to confirm | Count the 1st of each month after first use, cap 12 per calendar year, reset each January. Confirm with a worked example. | Mon 28 Dec | Sponsor |
| DEC-05 | Are there existing prototype users with data to import? | Yes / No | Ask the owner. If yes, US-81 becomes Must. | Mon 14 Dec | Sponsor |
| DEC-06 | Is Google sign-in in scope? | Yes / No | No for launch. | Mon 14 Dec | Sponsor |
| DEC-07 | Are playlists limited in size? | None / Set a cap | No cap until pilot feedback. | Mon 28 Dec | BA |
| DEC-08 | Language of the interface? | English / Vietnamese / Both | English only for launch. | Mon 14 Dec | Sponsor |
| DEC-09 | Can a finished item be reopened as "reading" again? The spec does not say. | Yes / No | Yes, and the finished date is cleared. | Mon 28 Dec | BA |
