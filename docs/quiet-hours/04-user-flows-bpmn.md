# Quiet Hours: User Flows and BPMN Process Models

Version 0.1 · 9 Dec 2026 · Status: draft for review
Related: `03-brd.md`, `05-srs.md`

## 1. How to read the diagrams

- **Flow diagrams** (flowcharts) show what a person clicks through on screen.
- **BPMN-style models** show the business process across lanes: Person, App, Account service (Supabase Auth), Database, and Owner (admin). Notation used:
  - Rounded boxes: tasks or screens
  - Diamonds: decisions (gateways)
  - Stadium shapes: start and end events
  - Subgraphs: pools or lanes
- The diagrams are written as Mermaid, so they render in any Mermaid-aware viewer. They are a close BPMN approximation, not a BPMN 2.0 XML file. If a true BPMN 2.0 file is needed for a tool such as bpmn.io, it can be built from these models.

## 2. Flow index

| ID | Flow | Actor | Diagram | Priority |
|---|---|---|---|---|
| UF-01 | Open app and sign in | Person | Section 3 | Must |
| UF-02 | Receive invitation and set password | Owner, Person | Section 4 (BPMN) | Must |
| UF-03 | Forgot password and reset | Person | Section 5 | Must |
| UF-04 | Add, edit and finish an item | Person | Section 6 | Must |
| UF-05 | Write and edit a journal entry | Person | Section 7 (table) | Must |
| UF-06 | Save and play a music link | Person | Section 7 (table) | Must |
| UF-07 | Save preferences | Person | Section 7 (table) | Must |
| UF-08 | First sign-in: import browser data | Person | Section 8 (BPMN) | Should (Must if DEC-05) |
| UF-09 | Export backup | Person | Section 9 | Must (launch) |
| UF-10 | Sign out | Person | Section 3 | Must |

## 3. UF-01 Open app, sign in and sign out

Key rule: nothing loads before sign-in (BR-02).

```mermaid
flowchart TD
  subgraph PERSON["Person"]
    A([Open app]) --> B{Signed-in session on this device?}
    L[Enter email and password] --> M{Credentials accepted?}
    M -- No --> N[See error message] --> L
    R([Room shown]) --> O[Click sign out]
    O --> E([Back to sign-in screen])
  end
  subgraph APP["App"]
    B -- No --> C[Show sign-in screen only, load no data or music]
    C --> L
    M -- Yes --> D[Load profile, items, journal, music links, playlists]
    D --> R
    B -- Yes --> D2[Load the same data as above] --> R
    O --> P[Clear in-page data and session]
    P --> E
  end
  subgraph AUTH["Account service"]
    M -. checks .-> V[Verify credentials, issue session]
    V -. session .-> D
  end
```

Exceptions:
- E1: Account is not confirmed. Show "Check your email for the invitation link" and offer the resend option (Owner resend, see UF-02).
- E2: Session expired. Return to the sign-in screen with a short message and keep no data on screen.
- E3: Network error during load. Show the room in an error state with a retry button; do not show partial data as if complete.

## 4. UF-02 Invitation and first password (BPMN)

Lanes: Owner, Account service, Invitee, App. Key rule: public sign-up is closed (RULE-01).

```mermaid
flowchart LR
  subgraph OWNER["Owner"]
    S([Start]) --> O1[Enter invitee email in account dashboard]
    O1 --> O2{Invitee already has an account?}
    O2 -- Yes --> O3[Do nothing or resend reset link] --> EO([End])
    O2 -- No --> O4[Send invitation]
  end
  subgraph AUTHSVC["Account service"]
    O4 --> A1[Create invited account, send email link]
    A1 --> A2[(Trigger creates profile row)]
    A2 --> A3{Link used within validity period?}
    A3 -- No --> A4[Mark invitation expired] --> EX([Owner must re-invite])
  end
  subgraph INVITEE["Invitee"]
    A3 -- Yes --> I1[Open link and see set-password screen]
    I1 --> I2[Enter password twice]
    I2 --> I3{Passwords match and meet rules?}
    I3 -- No --> I2
  end
  subgraph APPL["App"]
    I3 -- Yes --> P1[Save password through account service]
    P1 --> P2[Sign in automatically]
    P2 --> P3([Room shown, first-use date set])
  end
```

Exceptions:
- E1: A public sign-up call is made. The account service rejects it (US-04).
- E2: Email not delivered. Owner checks spam, then re-sends.

## 5. UF-03 Forgot password and reset (flow)

```mermaid
flowchart TD
  A([Sign-in screen]) --> B[Click Forgot password]
  B --> C[Enter email]
  C --> D{Email is an existing account?}
  D -- Yes --> E[Send reset link]
  D -- No --> F[Show the same message as for Yes]
  E --> G[Open link within validity period]
  F --> H([Back to sign-in screen])
  G --> I{Link valid?}
  I -- No --> J[Show expired link message and option to request another] --> B
  I -- Yes --> K[Enter new password twice]
  K --> L{Passwords match and meet rules?}
  L -- No --> K
  L -- Yes --> M[Save new password] --> N([Signed in, room shown])
```

Note: the reset response is the same whether or not the email exists, so the form does not reveal who has an account.

Note for DEC-01: if encryption is approved, a password reset does not recover encrypted notes or journal text. The reset screen must say this.

## 6. UF-04 Add, edit and finish an item (BPMN)

Lanes: Person, App, Database. Key rules: RULE-02, RULE-03, RULE-04.

```mermaid
flowchart LR
  subgraph PERSON2["Person"]
    S([Click add plus button]) --> F1[Choose book or film]
    F1 --> F2[Enter title, creator, length, status, date, stars, notes, spine]
    F2 --> F3[Click save]
    E1[Open item detail] --> E2[Edit fields or stars]
    E2 --> F3
    D1[Click mark as read or watched] --> D2([Done])
  end
  subgraph APP2["App"]
    F3 --> V{Title filled in?}
    V -- No --> V1[Show title required message] --> F2
    V -- Yes --> V2{Status changed to done?}
    V2 -- Yes --> V3[Set finished date to today] --> SAVE
    V2 -- No --> SAVE[Send save request]
    D1 --> V3
  end
  subgraph DB["Database"]
    SAVE --> DB1{Row belongs to this user and rules pass?}
    DB1 -- No --> DB2[Reject and show error] --> F2
    DB1 -- Yes --> DB3[(Insert or update items row)]
    DB3 --> SHELF[Shelf updated in app] --> DONE([Item on shelf])
  end
  subgraph PERSON3["Person (delete)"]
    X1[Click delete] --> X2{Confirm delete?}
    X2 -- No --> DONE
    X2 -- Yes --> X3[Remove row] --> DONE
  end
```

Exceptions:
- E1: The save fails because of network. The form stays open with the entered data and a retry button.
- E2: Stars outside 0 to 5 cannot be selected (the control allows only those values).

## 7. UF-05 to UF-07 Journal, music and preferences (steps)

**UF-05 Journal entry**

| Step | Person | App | Rule |
|---|---|---|---|
| 1 | Opens journal, clicks new entry | Shows date (today) and empty text | |
| 2 | Writes text | Accepts text | Text required (US-30) |
| 3 | Clicks save | Saves to journal_entries, shows it at the top of the list | Newest first (US-31) |
| 4 | Edits or deletes an entry | Updates or removes; delete asks to confirm | |

**UF-06 Save and play a music link**

| Step | Person | App | Rule |
|---|---|---|---|
| 1 | Pastes a YouTube video or playlist link, adds a label | Reads the video ID or playlist ID | Needs at least one (US-40) |
| 2 | Clicks save | If 12 links already saved, shows "Limit of 12 links reached" and stops | RULE-05 |
| 3 | Clicks play on a saved link | Loads the link in the corner pill and starts playback | US-41 |
| 4 | Pauses, resumes, stops, or changes loop and shuffle | Saves loop and shuffle to profile | US-42 |

**UF-07 Save preferences**

| Step | Person | App | Rule |
|---|---|---|---|
| 1 | Changes pomodoro length, weather, volumes, loop or shuffle | Shows the new value immediately | RULE-06 |
| 2 | Leaves the setting | Saves to profile; shows a small "saved" message | US-50 |
| 3 | Opens the app on another device | Loads the saved value | BR-04 |

## 8. UF-08 First sign-in: import browser data (BPMN)

Runs once, only when the app finds prototype data in this browser (DEC-05 = yes). Key rule: nothing is deleted until the import is confirmed.

```mermaid
flowchart LR
  subgraph PER["Person"]
    S([First sign-in on this device]) --> P1{Accept import offer?}
    P1 -- No --> P2[Keep browser copy, skip import] --> END1([Room shown])
    P1 -- Yes --> P3[Confirm import]
  end
  subgraph APPI["App"]
    S --> CHK{Browser data present and not yet imported?}
    CHK -- No --> END1
    CHK -- Yes --> OFFER[Show import offer with item and link counts]
    OFFER --> P1
    P3 --> I1[Read browser data]
    I1 --> I2[Check data shape and limits, e.g. 12 links]
    I2 --> I3{Data valid?}
    I3 -- No --> I4[Show what is wrong and keep browser copy] --> END2([Import stopped])
    I3 -- Yes --> I5[Set first-use date from prototype data]
  end
  subgraph DBI["Database"]
    I5 --> D1[(Insert items, journal, links, preferences)]
    D1 --> D2{All rows written?}
    D2 -- No --> D3[Roll back, keep browser copy] --> END2
    D2 -- Yes --> D4[Mark import done for this account]
  end
  subgraph APPC["App"]
    D4 --> C1[Compare counts with browser data]
    C1 --> C2{Counts match?}
    C2 -- No --> D3
    C2 -- Yes --> C3[Clear browser copy] --> END3([Room shown, imported])
  end
```

Exceptions:
- E1: Import has already run for this account. Offer is not shown again.
- E2: Encryption on (DEC-01 = yes): the app asks for the passphrase and encrypts notes and journal text before writing them (G-08).

## 9. UF-09 Export backup (flow)

```mermaid
flowchart TD
  A([Settings]) --> B[Click export backup]
  B --> C[App reads profile, items, journal, music links, playlists]
  C --> D{All reads succeeded?}
  D -- No --> E[Show error, no file made] --> B
  D -- Yes --> F[Build JSON file]
  F --> G{Encryption on?}
  G -- Yes --> H[Export contains scrambled text; say so in the file name or message]
  G -- No --> I[Export contains plain text]
  H --> J[Download file]
  I --> J
  J --> K([File saved on device])
```

## 10. Screen navigation map

```mermaid
flowchart LR
  SIGN[Sign in] --> ROOM[Room]
  SIGN --> FORGOT[Forgot password]
  FORGOT --> SIGN
  INVITE[Accept invite and set password] --> ROOM
  ROOM --> ADD[Add or edit item]
  ROOM --> DETAIL[Item detail]
  DETAIL --> ADD
  ROOM --> MUSIC[Music on laptop]
  ROOM --> JOURNAL[Journal]
  ROOM --> SETTINGS[Settings]
  ROOM --> LIB[Library]
  ROOM --> REPORT[Monthly report]
  ROOM --> ACCT[Account]
  ROOM --> FOCUS[Focus mode]
  SETTINGS --> EXPORT[Export backup]
  ACCT --> SIGN
```

## 11. Open points in the flows

- OP-1: Can an item be moved back from done to now (DEC-09)? Diagram UF-04 assumes yes.
- OP-2: How long does an invitation link stay valid? Assumed 7 days (to confirm).
- OP-3: How long does a reset link stay valid? Assumed 60 minutes (to confirm).
- OP-4: Does the owner get a resend option in the app, or only from the dashboard? Assumed dashboard only at launch.
