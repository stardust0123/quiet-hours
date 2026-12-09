# Quiet Hours: Project Charter

Version 0.1 · 9 Dec 2026 · Status: draft for sponsor approval
Related: `01-requirements-breakdown.md`, `03-brd.md`

Items in [brackets] are not known yet and must be filled in by the sponsor.

## 1. Project summary

| Field | Value |
|---|---|
| Project name | Quiet Hours: account-backed release |
| Product | A personal reading, watching and journalling room, currently a single HTML page that keeps data in the browser |
| Sponsor | [Name, role] |
| Product owner | Business Analyst (this document) until a PO is named |
| Delivery lead | [Name] |
| Start | Mon 14 Dec 2026 |
| Target pilot | Mon 11 Jan 2027 |
| Target release | Fri 22 Jan 2027 (proposed) |
| Budget | [Amount]. Includes hosting plan and email for invitations. |

## 2. Background and problem

The prototype saves everything in the browser. That means data stays on one device, is lost when browser storage is cleared, and cannot be shared safely between devices. It also has no sign-in, so anyone who opens the page sees the room. The SQL files and the build spec describe a version with accounts and a server database. This project delivers that version.

## 3. Objectives

Each objective is measurable and has a date.

| # | Objective | Measure | Target date |
|---|---|---|---|
| O-1 | Only invited people can use the app | Public sign-up test fails; invited sign-in works | S1 review, 24 Dec 2026 |
| O-2 | Each person sees only their own data | Cross-user access tests pass (0 leaks) | 24 Dec 2026 |
| O-3 | Core features work from the server | Items, journal, music links and preferences save and reload on a second device | 24 Dec 2026 |
| O-4 | Users can recover access and keep a copy of their data | Reset email works; JSON export works and includes all data types | 8 Jan 2027 |
| O-5 | Existing browser data is not lost (if DEC-05 = yes) | 100% of prototype items, journal entries and links imported in test | 8 Jan 2027 |
| O-6 | Pilot group uses the app | [N] invited people sign in and save at least one item in the first week | 22 Jan 2027 |

## 4. Scope

### In scope (launch)
- Invite-only accounts, sign-in, sign-out, session persistence, password set and reset
- Items (books and films): add, edit, delete, status change, stars, spine look
- Journal: add, edit, delete, list
- Music: up to 12 saved links, corner pill player, loop and shuffle saved
- Preferences saved to the account (pomodoro, weather, volumes, defaults)
- JSON export and one-time import from browser data (if DEC-05 = yes)
- Playlists, library and monthly report (Sprint 2, may slip to the pilot period)

### Out of scope (launch)
- Public sign-up, Google sign-in, other social sign-in
- Account deletion (Could, after launch)
- Monthly report PNG and SVG download (Later)
- Native mobile apps, offline mode, sharing between users
- Optional passphrase encryption, unless DEC-01 is yes and the sponsor agrees the extra time

## 5. Deliverables

| Deliverable | Owner | Due |
|---|---|---|
| Requirements breakdown, charter, BRD, user flows and BPMN, SRS | BA | 15 Dec 2026 |
| Decisions DEC-01 to DEC-03 closed | Sponsor | 15 Dec 2026 |
| Working sign-in and room with server data (Sprint 1 build) | Dev | 24 Dec 2026 |
| Password reset, export, import, playlists, library (Sprint 2 build) | Dev | 8 Jan 2027 |
| Test report (security, data isolation, sign-in, core flows) | QA | 11 Jan 2027 |
| Pilot invitations and feedback summary | BA | 22 Jan 2027 |
| Updated SRS and user guide for the release | BA | 22 Jan 2027 |

## 6. Milestones

| Milestone | Date | Gate |
|---|---|---|
| M1: Decisions closed | Tue 15 Dec 2026 | DEC-01, DEC-02, DEC-03 closed |
| M2: Sprint 1 review | Thu 24 Dec 2026 | Sprint 1 goal met (see requirements breakdown) |
| M3: Sprint 2 review and feature freeze | Fri 8 Jan 2027 | All Must stories done; Should stories may move |
| M4: Test sign-off | Mon 11 Jan 2027 | No open high-severity defects; security tests pass |
| M5: Pilot start | Mon 11 Jan 2027 | Pilot invitations sent |
| M6: Release | Fri 22 Jan 2027 | Pilot feedback reviewed; go or no-go |

## 7. Stakeholders

| Stakeholder | Role in project | Interest | Involvement |
|---|---|---|---|
| Sponsor / owner | Approves scope, budget and decisions | Product goes live safely | Decisions, sprint reviews |
| End users (pilot group) | Use the app, give feedback | Privacy, reliability, keeping their data | Pilot, feedback |
| Developer | Builds the app and database | Clear spec | Daily work |
| QA | Tests data isolation and flows | Testable criteria | Test plan and sign-off |
| Designer | Keeps the look of the prototype | Visual consistency | Reviews screens |
| Business Analyst | Requirements, flows, acceptance | Complete and agreed requirements | All documents |

## 8. Governance and reporting

- Sprint review every second Thursday or Friday, with the sponsor.
- Sprint planning at the start of each sprint; backlog kept in the requirements breakdown.
- Change requests go to the sponsor in writing. A change that adds to a sprint must remove the same effort, or move to a later sprint.
- Decisions are logged in the decisions table (DEC-xx) and are final only when the sponsor signs them.
- Status: short weekly note with progress, risks and decisions needed.

## 9. Assumptions

- Supabase Auth and Postgres are used (DEC-02).
- Invitations are sent from the Supabase dashboard by the owner (DEC-03).
- The team works 9 days in Sprint 1 and 10 days in Sprint 2.
- The SQL files in the project are the starting point for the schema and are reviewed before running.
- YouTube embeds keep working for the links people save.

## 10. Constraints

- Launch date is fixed at 22 Jan 2027 for the pilot. [Confirm with the sponsor.]
- Two-week sprints; Sprint 1 has a public holiday.
- Only one developer, so scope must be cut, not extended, if work runs late.
- Data is personal: no sharing between users, and no analytics that identify people.

## 11. Dependencies

| Dependency | Needed for | Needed by |
|---|---|---|
| Supabase project and billing plan | All server work | Mon 14 Dec |
| Decision on encryption (DEC-01) | Journal and notes stories, export | Tue 15 Dec |
| Email sending set up for invitations and resets | US-05, US-06 | Mon 28 Dec |
| List of prototype users, if import is needed (DEC-05) | US-81 | Mon 14 Dec |

## 12. Risks

| ID | Risk | Likelihood | Impact | Mitigation | Owner |
|---|---|---|---|---|---|
| R-01 | Passphrase forgotten, so encrypted notes and journal cannot be recovered | Medium (if DEC-01 yes) | High | Warn at setup; show a recovery note; keep encryption optional; test the reset path | Sponsor, BA |
| R-02 | Row-level security set up wrong, so one user sees another's data | Low | Very high | Test with two accounts as part of each story; review every policy before release | QA |
| R-03 | Sign-up left open | Low | High | Deployment checklist item; test that the API rejects sign-up | Dev |
| R-04 | Holiday period reduces Sprint 1 capacity | High | Medium | Pre-agreed cut list (requirements breakdown, section 4) | Delivery lead |
| R-05 | Scope growth (playlists, library, report) | High | Medium | Must and Should split; Later list; sponsor approves additions | Sponsor |
| R-06 | Import from prototype loses or mangles data | Medium | High | Import tested on a copy of real data; keep local copy until success is confirmed | Dev, QA |
| R-07 | Third-party video links stop playing | Medium | Low | Show a clear message; let user edit the link | Dev |
| R-08 | Single developer absence | Medium | High | Documentation (this set); daily commits; a second person reviews key code | Delivery lead |
| R-09 | Hosting limits (storage, rows, email sending) reached in pilot | Low | Medium | Check plan limits before pilot; monitor usage | Dev |

## 13. Success criteria

The project is a success when:
1. O-1 to O-4 are met at their dates.
2. No high-severity security or data-isolation defect is open at release.
3. The pilot group can sign in, reset a password, add an item, write a journal entry, save a link and export their data without help.
4. The sponsor accepts the release at the go or no-go review.

## 14. Approval

| Role | Name | Decision | Date | Signature |
|---|---|---|---|---|
| Sponsor | [ ] | Approve / Reject | [ ] | [ ] |
| Delivery lead | [ ] | Approve / Reject | [ ] | [ ] |
| Business Analyst | [ ] | Approve / Reject | [ ] | [ ] |
