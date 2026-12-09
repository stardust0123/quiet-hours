# Quiet Hours: Software Requirements Specification (SRS)

Version 0.1 · 9 Dec 2026 · Status: draft for review by developer and QA
Document owner: Business Analyst
Related: `01-requirements-breakdown.md`, `03-brd.md`, `04-user-flows-bpmn.md`, `quiet-hours-build-spec.md`, and the SQL files in this folder

## 1. Introduction

### 1.1 Purpose
This SRS defines the behaviour of the account-backed Quiet Hours release. It is the reference for the developer, the QA tester and the sponsor's acceptance.

### 1.2 Scope
Quiet Hours is a web app for a personal room with books and films on shelves, a dated journal, saved music links, and preferences. The release adds invite-only accounts, server storage locked per user, password reset, export and a one-time import from the browser prototype.

### 1.3 Definitions

| Term | Meaning |
|---|---|
| Person / user | An invited, signed-in member |
| Owner | The person who runs the app and sends invitations |
| Item | A book or film on the shelves |
| Room | The home screen |
| RLS | Row Level Security in Postgres: rules that limit each row to its owner |
| Account service | Supabase Auth, which handles passwords, sessions and email |
| Corner pill | The small audio-only player that stays visible while music plays |
| Shall | Mandatory requirement |
| Should / May | Recommended / optional |

### 1.4 References
- Quiet Hours build spec (`quiet-hours-build-spec.md`)
- Schema: `quiet-hours-supabase.sql`, `quiet-hours-supabase-playlists.sql`, `quiet-hours-supabase-encryption.sql`
- Requirements breakdown, BRD, user flows and BPMN (documents 01, 03, 04)

## 2. Overall description

### 2.1 Product perspective
A new version of an existing single-page prototype. The page's three functions for signing in, signing up and signing out are connected to the account service. Saving and loading functions are replaced with calls to the database. The `connected` flag is set to true, which removes the "Skip for now (design preview only)" link.

### 2.2 User classes

| Class | Description | Access |
|---|---|---|
| Member | Invited person | Own data only |
| Owner (admin) | Runs the project; invites people in the account service dashboard | Account administration only; no access to member content through the app |
| Visitor | Not yet signed in | Sign-in and reset screens only |

### 2.3 Operating environment
- Browser: latest two versions of Chrome, Edge, Firefox and Safari; Chrome on Android and Safari on iOS.
- Screen: from 360 px wide to desktop.
- Backend: Supabase project (Postgres, Auth, email delivery).
- Client: one HTML page with its own script and styles.

### 2.4 Design and implementation constraints
- Passwords are never stored, logged or read by the app.
- Schema is changed only by the SQL files in the project, run in order: base, playlists, encryption.
- Sign-up is closed in the account service settings.
- The app is English only for launch (DEC-08).

### 2.5 Assumptions and dependencies
- Supabase Auth is used (DEC-02).
- Email delivery is set up for invitations and reset.
- YouTube embeds remain available.

## 3. Context

```mermaid
flowchart LR
  P([Member]) -->|uses| APP[Quiet Hours web app]
  O([Owner]) -->|invites, resets| DASH[Account service dashboard]
  APP -->|sign-in, sign-up closed, sessions| AUTH[Supabase Auth]
  AUTH -->|invitation and reset emails| MAIL[Email delivery]
  APP -->|reads and writes own rows| DB[(Supabase Postgres with RLS)]
  APP -->|plays audio via embed| YT[YouTube embed]
  APP -.->|one-time import, then cleared| LS[(Browser storage of prototype)]
  APP -->|JSON download| P
  DASH --> AUTH
```

## 4. Functional requirements

Priority: M = Must, S = Should, C = Could. Sprint target from the requirements breakdown. Each requirement traces to user stories (US) and business requirements (BR).

### 4.1 Access and accounts (FR-AUTH)

| ID | Requirement | Pri | Sprint | Trace |
|---|---|---|---|---|
| FR-AUTH-01 | The app shall show only the sign-in screen when no session exists, and shall send no requests for member data in that state. | M | S1 | US-01, BR-02 |
| FR-AUTH-02 | The app shall let a visitor sign in with email and password through the account service. | M | S1 | US-02 |
| FR-AUTH-03 | On failed sign-in, the app shall show an error message and load no member data. | M | S1 | US-02 |
| FR-AUTH-04 | On successful sign-in, the app shall load the member's profile, items, journal entries, music links and playlists before showing the room. | M | S1 | US-02, BR-04 |
| FR-AUTH-05 | The app shall keep the session on reload until sign-out or expiry. | M | S1 | US-08 |
| FR-AUTH-06 | On sign-out, the app shall end the session, clear all member data from the page and return to the sign-in screen. | M | S1 | US-03, BR-05 |
| FR-AUTH-07 | The account service shall reject sign-up requests from anyone not invited. | M | S1 | US-04, BR-01, RULE-01 |
| FR-AUTH-08 | The sign-up tab shall be visible but disabled with the text "Sign-up is closed, accounts are created by invitation". | S | S1 | US-07 |
| FR-AUTH-09 | An invited person shall be able to open the invitation link, set a password and be signed in. | M | S1 | US-05, UF-02 |
| FR-AUTH-10 | A visitor shall be able to request a password reset link by entering their email. The response shall be the same whether or not the email has an account. | M | S2 | US-06, BR-06, UF-03 |
| FR-AUTH-11 | A reset link shall work once and expire after a set time (proposed 60 minutes). | M | S2 | US-06, OP-3 |
| FR-AUTH-12 | A new account shall get one profile row, created automatically, with the first-use date set to the creation date. | M | S1 | BR-04, G-06 |

### 4.2 Room and items (FR-ITEM)

| ID | Requirement | Pri | Sprint | Trace |
|---|---|---|---|---|
| FR-ITEM-01 | The member shall be able to add a book or a film with type, title, creator, status, length, date, stars, notes, spine style, spine colour and text colour. | M | S1 | US-10 |
| FR-ITEM-02 | Title shall be required (at least one character). All other fields may be empty. | M | S1 | US-10, RULE-02 |
| FR-ITEM-03 | Type shall be `book` or `film`. Status shall be `now` or `done`. Stars shall be an integer from 0 to 5. | M | S1 | RULE-03, RULE-04 |
| FR-ITEM-04 | Spine style shall be one of: for books, classic, minimal, bold, pastel, plain, frame, band, stripes, dots, photo, script; for films, stripe, sticker, neon, mono. | M | S1 | Spec §3, G-02 |
| FR-ITEM-05 | The member shall be able to edit any field of their item. | M | S1 | US-11 |
| FR-ITEM-06 | The member shall be able to delete an item after a confirmation step. | M | S1 | US-12 |
| FR-ITEM-07 | When an item's status is set to done, the app shall set its date to the finished date (today, unless the member changes it). | M | S1 | US-13, G-07 |
| FR-ITEM-08 | When an item's status is set back to now, the finished date shall be cleared and the item shall show as in progress. (Pending DEC-09.) | S | S2 | DEC-09 |
| FR-ITEM-09 | The member shall be able to set stars from the item detail view. | M | S1 | US-14 |
| FR-ITEM-10 | The add and edit form shall show a live spine preview. | S | S2 | US-15 |
| FR-ITEM-11 | New items shall use the default spine style from preferences (book or film). | S | S2 | US-16, US-51 |

### 4.3 Journal (FR-JRNL)

| ID | Requirement | Pri | Sprint | Trace |
|---|---|---|---|---|
| FR-JRNL-01 | The member shall be able to create a journal entry with a date (default today) and text. | M | S1 | US-30 |
| FR-JRNL-02 | Entry text shall be required (at least one character). | M | S1 | US-30 |
| FR-JRNL-03 | Entries shall be listed newest first by date. | M | S1 | US-31 |
| FR-JRNL-04 | The member shall be able to edit and delete their own entries. Delete shall ask for confirmation. | M | S1 | US-31 |

### 4.4 Music (FR-MUS)

| ID | Requirement | Pri | Sprint | Trace |
|---|---|---|---|---|
| FR-MUS-01 | The member shall be able to save a YouTube video or playlist link with a label. At least one of video ID or playlist ID shall be present. | M | S1 | US-40 |
| FR-MUS-02 | The app shall allow no more than 12 saved links per member. A 13th save shall show "Limit of 12 links reached" and not write. | M | S1 | US-40, RULE-05, G-01 |
| FR-MUS-03 | Saved links shall be listed newest first. | M | S1 | US-40 |
| FR-MUS-04 | The member shall be able to play a saved link. The corner pill shall show the label and provide pause, play and stop. | M | S1 | US-41 |
| FR-MUS-05 | Stop shall unload the player. | M | S1 | US-41 |
| FR-MUS-06 | Loop and shuffle values shall be saved to the member's profile when changed. | S | S1 | US-42 |
| FR-MUS-07 | The member shall be able to create a playlist with a name and an ordered list of saved songs. | S | S2 | US-60, US-61 |
| FR-MUS-08 | Playlists shall store the ordered song list as IDs of saved links. | S | S2 | Playlists SQL |
| FR-MUS-09 | Deleting a saved link shall remove its ID from every playlist. | S | S2 | G-09 |
| FR-MUS-10 | The next control shall work only when a playlist is playing. | S | S2 | Spec §2 |
| FR-MUS-11 | Weather, ambient sound choice and volumes shall be saved to the profile. | S | S2 | US-44 |

### 4.5 Preferences and profile (FR-PREF)

| ID | Requirement | Pri | Sprint | Trace |
|---|---|---|---|---|
| FR-PREF-01 | The member's preferences shall be saved to the profile: pomodoro minutes (5 to 60, default 25), weather (clear, light or storm), ambient volume (0 to 1), music volume (0 to 100), loop, shuffle, default book style and default film style. | M | S1 | US-50, RULE-06 |
| FR-PREF-02 | Changes shall be saved without a separate save button, and the app shall show a short "saved" message. | M | S1 | US-50 |
| FR-PREF-03 | The plant count shall be calculated from the first-use date, not stored. | S | S2 | US-52, RULE-07, DEC-04 |
| FR-PREF-04 | The member shall be able to view a plant garden preview. | S | S2 | US-52 |

### 4.6 Library and report (FR-LIB)

| ID | Requirement | Pri | Sprint | Trace |
|---|---|---|---|---|
| FR-LIB-01 | The library shall search title and creator, and filter by type and status. Filters shall combine. | S | S2 | US-70 |
| FR-LIB-02 | The library shall show a table of all items and counts for the current filter. | S | S2 | US-71 |
| FR-LIB-03 | The monthly report shall let the member pick a month and show that month's top notes and the shelves of items with a date in that month. | S | S2 | US-72 |
| FR-LIB-04 | The report may be downloaded or copied as PNG or SVG. | C | Later | US-73 |

### 4.7 Data portability (FR-DATA)

| ID | Requirement | Pri | Sprint | Trace |
|---|---|---|---|---|
| FR-DATA-01 | The member shall be able to download a JSON file with profile, items, journal entries, music links and playlists. | M | S2 | US-80, BR-07, G-03 |
| FR-DATA-02 | If the export contains unreadable (encrypted) text, the file shall say so. (Pending DEC-01.) | M | S2 | DEC-01 |
| FR-DATA-03 | When the member first signs in on a device holding prototype data, the app shall offer a one-time import of items, journal entries, music links and preferences. | S (M if DEC-05) | S2 | US-81, BR-08 |
| FR-DATA-04 | The import shall check data validity, including the 12-link limit and the item rules, before writing. | S | S2 | US-81, RULE-05 |
| FR-DATA-05 | The import shall write all rows or none. If any write fails, the browser copy shall be kept. | S | S2 | US-81 |
| FR-DATA-06 | After a successful import, the browser copy shall be cleared and the import shall not run again for that account. | S | S2 | US-81 |

### 4.8 Account management (FR-ACC)

| ID | Requirement | Pri | Sprint | Trace |
|---|---|---|---|---|
| FR-ACC-01 | The member shall see their signed-in email and a sign-out button on the Account screen. | M | S1 | Spec §2 |
| FR-ACC-02 | The member may delete their account and all data after a two-step confirmation. | C | Later | US-90, BR-09 |

### 4.9 Private content (FR-ENC, pending DEC-01)

| ID | Requirement | Pri | Sprint | Trace |
|---|---|---|---|---|
| FR-ENC-01 | If enabled, the member shall set a passphrase. A salt and a check value shall be stored in the profile, never the passphrase itself. | M if approved | S1 | Encryption SQL |
| FR-ENC-02 | When enabled, notes and journal text shall be encrypted in the browser before saving, and stored with the `enc1:` prefix. The passphrase and key shall never be sent to the server. | M if approved | S1 | Encryption SQL |
| FR-ENC-03 | If the passphrase is wrong, encrypted content shall not be shown, and the app shall say so. | M if approved | S1 | US-95 |
| FR-ENC-04 | The reset screen shall say that a password reset does not recover encrypted content. | M if approved | S2 | DEC-01, R-01 |

### 4.10 Focus and pomodoro (FR-FOC)

| ID | Requirement | Pri | Sprint | Trace |
|---|---|---|---|---|
| FR-FOC-01 | The pomodoro timer shall use the saved length. Running state shall not be stored. | C | Later | US-11X |
| FR-FOC-02 | Focus mode shall enlarge the window and desk and store nothing. | C | Later | Spec §2 |

## 5. Data requirements

### 5.1 Entity relationship diagram

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : "has one"
  AUTH_USERS ||--o{ ITEMS : "owns"
  AUTH_USERS ||--o{ MUSIC_LINKS : "owns"
  AUTH_USERS ||--o{ JOURNAL_ENTRIES : "owns"
  AUTH_USERS ||--o{ PLAYLISTS : "owns"
  PLAYLISTS }o..o{ MUSIC_LINKS : "song_ids lists IDs (no foreign key)"

  PROFILES {
    uuid user_id PK
    text email
    text display_name
    date first_use_date
    int pomodoro_minutes
    text weather
    numeric ambient_volume
    int music_volume
    bool music_loop
    bool music_shuffle
    text default_book_style
    text default_film_style
    text enc_salt
    text enc_check
  }
  ITEMS {
    uuid id PK
    uuid user_id FK
    text type
    text title
    text creator
    text status
    int stars
    int length
    date item_date
    text notes
    text spine
    text color
    text text_color
  }
  MUSIC_LINKS {
    uuid id PK
    uuid user_id FK
    text video_id
    text playlist_id
    text label
  }
  JOURNAL_ENTRIES {
    uuid id PK
    uuid user_id FK
    date entry_date
    text body
  }
  PLAYLISTS {
    uuid id PK
    uuid user_id FK
    text name
    jsonb song_ids
  }
```

### 5.2 Data rules

| ID | Rule | Enforced by |
|---|---|---|
| DR-01 | Every row has an owner; reads and writes are limited to rows where owner is the signed-in user. | RLS policies on all four tables and on playlists |
| DR-02 | Pomodoro 5 to 60; music volume 0 to 100; ambient 0 to 1; weather in clear, light, storm. | Check constraints (in SQL) |
| DR-03 | Item type, status and stars are constrained. | Check constraints (in SQL) |
| DR-04 | Item spine style values are constrained by type. | To add (G-02) |
| DR-05 | Music links: at least one of video ID or playlist ID. | Check constraint (in SQL) |
| DR-06 | Music links: maximum 12 per member. | Trigger to add (G-01) and app check |
| DR-07 | Journal text and item title are non-empty. | Check constraints (in SQL) |
| DR-08 | Deleting a music link removes its ID from playlists. | Trigger or app logic to add (G-09) |
| DR-09 | Timestamps update on change. | Triggers (in SQL) |
| DR-10 | A profile is created when an account is created. | Trigger `handle_new_user` (in SQL) |

### 5.3 Data retention
- Member data is kept until the member deletes it or the account is deleted (FR-ACC-02).
- When an account is deleted, all rows are removed by cascade delete.
- Backups are the responsibility of the hosting plan; the sponsor confirms the retention period.

## 6. External interface requirements

### 6.1 User interface
- Visual style matches the prototype (shelves, window, desk, pill player).
- Plain text output for all member text; no HTML rendering of titles, notes or journal text (RULE-08).
- Keyboard use for forms, with visible focus.

### 6.2 Software interfaces

| Interface | Use | Notes |
|---|---|---|
| Supabase Auth | Sign-in, session, password set and reset, invitation email | Sign-up closed (FR-AUTH-07) |
| Supabase Postgres REST API | Reads and writes of member rows | Uses the signed-in session; RLS applies |
| Email delivery | Invitation and reset links | Owner checks it works before pilot |
| YouTube embed | Audio playback of saved links | Link failure shows a message (R-07) |

### 6.3 Hardware interfaces
None.

### 6.4 Communications
All traffic over HTTPS.

## 7. Non-functional requirements

| ID | Category | Requirement | Measure |
|---|---|---|---|
| NFR-01 | Security | Passwords are handled only by the account service; the app never reads, stores or logs them. | Code review; log check |
| NFR-02 | Security | Member data is readable and writable only by its owner, enforced in the database, not only in the page. | Two-account test on every table |
| NFR-03 | Security | Titles, notes and journal text are shown as plain text. | XSS test with script tags in each field |
| NFR-04 | Security | The app shall not expose the service key used for admin tasks in the page. | Code review of the page |
| NFR-05 | Privacy | No analytics or third-party scripts shall send member content. | Network check on test run |
| NFR-06 | Performance | Sign-in to room shall show within 3 seconds on a typical 4G connection, for a member with 500 items. | Timed test |
| NFR-07 | Performance | Saving a single item, journal entry or preference shall complete within 1 second, excluding network time. | Timed test |
| NFR-08 | Reliability | If a save fails, the app shall keep the entered data on screen and offer a retry. | Failure test (offline) |
| NFR-09 | Availability | The app shall be available at least 99% of the time during the pilot. (Measured by the hosting plan.) | Uptime report |
| NFR-10 | Usability | A new member shall be able to add an item in under 1 minute without help (usability check, 5 testers). | Test session |
| NFR-11 | Accessibility | Target WCAG 2.1 AA for text contrast, focus visibility and form labels. | Audit with a checker and keyboard walk-through |
| NFR-12 | Compatibility | Works on the browsers and screen sizes in section 2.3. | Test matrix |
| NFR-13 | Maintainability | Schema changes are made only through versioned SQL files in the project, run in order. | Project review |
| NFR-14 | Recoverability | A data export shall be possible at any time. | Test of FR-DATA-01 |
| NFR-15 | Logging | Errors are logged without member content. | Log review |

## 8. Use cases

| UC | Name | Actor | Main flow (short) | Alternate flows |
|---|---|---|---|---|
| UC-01 | Sign in | Member | Enter credentials, see room | Wrong password (FR-AUTH-03); network error |
| UC-02 | Accept invitation | Member | Open link, set password, see room | Link expired (owner re-invites) |
| UC-03 | Reset password | Member | Request link, set new password | Link expired; unknown email shows the same message |
| UC-04 | Add item | Member | Choose type, fill form, save | Title missing; network error |
| UC-05 | Mark item done | Member | Change status, finished date set | Reopen (DEC-09) |
| UC-06 | Write journal entry | Member | New entry, save | Empty text |
| UC-07 | Save music link | Member | Paste link, label, save | 12 link limit; invalid link |
| UC-08 | Play saved link | Member | Click play, pill shows label | Link unavailable (R-07) |
| UC-09 | Save preference | Member | Change value, see saved message | Save failure (NFR-08) |
| UC-10 | Import browser data | Member | Confirm import, check, write, clear browser copy | Invalid data; write failure (FR-DATA-05) |
| UC-11 | Export data | Member | Click export, download JSON | Read error |
| UC-12 | Sign out | Member | Click sign out | None |
| UC-13 | Invite member | Owner | Enter email in dashboard | Already has account |
| UC-14 | Create playlist (S2) | Member | Name, add and order songs | Empty name |

Full flows and diagrams are in document 04.

## 9. State models

### 9.1 Item status

```mermaid
stateDiagram-v2
  [*] --> Now: add item as reading or watching
  Now --> Done: mark as read or watched (finished date set)
  Done --> Now: reopen (DEC-09, cleared finished date)
  Now --> [*]: delete (after confirmation)
  Done --> [*]: delete (after confirmation)
```

### 9.2 Account (invitation) state

```mermaid
stateDiagram-v2
  [*] --> Invited: owner sends invitation
  Invited --> Active: password set (FR-AUTH-09)
  Invited --> Expired: link not used in time (OP-2)
  Expired --> Invited: owner re-invites
  Active --> ResetPending: reset requested (FR-AUTH-10)
  ResetPending --> Active: new password set (FR-AUTH-11)
  ResetPending --> Active: link expires, previous password still valid
  Active --> Deleted: member deletes account (Later)
  Deleted --> [*]
```

## 10. Sequence diagrams

### 10.1 Sign-in and load

```mermaid
sequenceDiagram
  actor M as Member
  participant APP as Quiet Hours app
  participant AUTH as Supabase Auth
  participant DB as Postgres with RLS
  M->>APP: Open app
  APP->>AUTH: Check session
  AUTH-->>APP: No session
  APP-->>M: Show sign-in only
  M->>APP: Email and password
  APP->>AUTH: Sign in
  alt Credentials rejected
    AUTH-->>APP: Error
    APP-->>M: Show error, load nothing
  else Credentials accepted
    AUTH-->>APP: Session token
    APP->>DB: Read profile, items, journal, links, playlists
    DB-->>APP: Rows where user_id is the member (RLS)
    APP-->>M: Show room
  end
```

### 10.2 Save item

```mermaid
sequenceDiagram
  actor M as Member
  participant APP as Quiet Hours app
  participant DB as Postgres with RLS
  M->>APP: Save item
  APP->>APP: Validate title, stars, spine style
  alt Invalid
    APP-->>M: Show message, keep form
  else Valid
    APP->>DB: Insert or update item with session token
    alt Policy or network failure
      DB-->>APP: Error
      APP-->>M: Keep data on screen, offer retry (NFR-08)
    else Success
      DB-->>APP: Saved row
      APP-->>M: Show item on shelf
    end
  end
```

### 10.3 Sign-out

```mermaid
sequenceDiagram
  actor M as Member
  participant APP as Quiet Hours app
  participant AUTH as Supabase Auth
  M->>APP: Sign out
  APP->>AUTH: End session
  AUTH-->>APP: Session ended
  APP->>APP: Clear in-page member data
  APP-->>M: Show sign-in screen only
```

## 11. Acceptance and test traceability

| Requirement group | Test type | Minimum test | Sprint |
|---|---|---|---|
| FR-AUTH-01 to 08 | Functional and security | Load page with no session; check no member requests; call sign-up API with uninvited email (must fail) | S1 |
| FR-AUTH-09 to 11 | Functional | Accept invite; reset link works once; expired link rejected | S1, S2 |
| FR-ITEM, FR-JRNL | Functional and data isolation | Create, edit, delete with two accounts; confirm the other account cannot read or change | S1 |
| FR-MUS-02 | Boundary | Save 12 links, 13th refused | S1 |
| FR-PREF-01 | Boundary | Pomodoro 4 and 61 refused; 5 and 60 accepted | S1 |
| FR-DATA-01 | Functional | Export contains every data type | S2 |
| FR-DATA-03 to 06 | Data integrity | Import on copy of real data; counts match; failure leaves browser copy | S2 |
| NFR-02 | Security | Direct REST calls with another user's ID return no rows | S1 |
| NFR-03 | Security | Script tags in title, notes, journal, label shown as text | S1 |

## 12. Traceability to business requirements

| BR | SRS requirements |
|---|---|
| BR-01 | FR-AUTH-07, FR-AUTH-09 |
| BR-02 | FR-AUTH-01 |
| BR-03 | DR-01, NFR-02 |
| BR-04 | FR-AUTH-04, FR-PREF-01, FR-ITEM-01, FR-JRNL-01, FR-MUS-01 |
| BR-05 | FR-AUTH-06 |
| BR-06 | FR-AUTH-10, FR-AUTH-11 |
| BR-07 | FR-DATA-01, FR-DATA-02 |
| BR-08 | FR-DATA-03 to FR-DATA-06 |
| BR-09 | FR-ACC-02 |
| BR-10 | FR-ENC-01 to FR-ENC-04 |
| BR-11 | Sprint plan (requirements breakdown, section 4) |

## 13. Open questions

| ID | Question | Link |
|---|---|---|
| OQ-1 | Encryption approved? | DEC-01 |
| OQ-2 | Plant rule and count reset | DEC-04 |
| OQ-3 | Prototype users to import? | DEC-05 |
| OQ-4 | Can an item move back to now? | DEC-09 |
| OQ-5 | Invitation and reset link validity | OP-2, OP-3 |
| OQ-6 | Retention period for backups | Section 5.3 |
| OQ-7 | Playlist size limit | DEC-07 |
