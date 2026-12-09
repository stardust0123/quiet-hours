# Quiet Hours: Business Requirements Document (BRD)

Version 0.1 · 9 Dec 2026 · Status: draft for sponsor review
Related: `02-project-charter.md`, `04-user-flows-bpmn.md`, `05-srs.md`

## 1. Purpose

This document states what the business needs from the account-backed version of Quiet Hours, why it needs it, and how success will be judged. It does not describe how the software is built; that is in the SRS.

## 2. Business problem

Quiet Hours is a personal room for books, films, a journal and music. Today it runs as one web page and keeps data in the browser of the device that opened it. This causes four business problems:

1. **Data is tied to one device.** Items added on a laptop do not appear on a phone.
2. **Data is easy to lose.** Clearing browser storage deletes the room.
3. **There is no access control.** Anyone with the page can see and change it. This is unacceptable once people trust the app with private notes.
4. **There is no way to recover or move data.** Users have no backup and no account to return to.

## 3. Business objectives

| ID | Objective | Why it matters |
|---|---|---|
| BO-1 | Restrict use to invited people | Private content must not be open to strangers |
| BO-2 | Keep each person's data private to them | Trust is the core of a journal product |
| BO-3 | Make data available on any device the person signs in to | Removes the device lock-in |
| BO-4 | Protect people from data loss | Backup, reset and import |
| BO-5 | Give a small pilot group a working release by 22 Jan 2027 | Test the model before wider use |

## 4. Current state and future state

| Area | Current state (prototype) | Future state (release) |
|---|---|---|
| Access | Open page, no sign-in | Invite-only sign-in; nothing loads before sign-in |
| Storage | Browser storage on one device | Server database, locked to each user |
| Backup | Manual, if the user exports | JSON export from the app, including all data types |
| Recovery | None | Password reset by email |
| Existing data | Lost if browser is cleared | One-time import into the account on first sign-in (if there is prototype data) |
| Music | Links saved in browser | Links and playlists saved to the account |
| Preferences | Browser storage | Saved to the account |

## 5. Stakeholders

| Stakeholder | Need |
|---|---|
| Owner and sponsor | A safe, private product that can be opened to a pilot group |
| Pilot users (invited) | Their room, journal and music follow them to any device; they can get back in and keep a copy |
| Support or the owner (for account admin) | Invite people, reset access when needed, without seeing private content |
| Team (build and test) | Clear rules that can be tested |

## 6. Business requirements

Each requirement is something the business needs. The SRS turns each one into testable statements.

| ID | Business requirement | Objective | Priority |
|---|---|---|---|
| BR-01 | Only people with an invitation can create an account and sign in. | BO-1 | Must |
| BR-02 | Nothing about a person's room, journal or music is shown or loaded before they sign in. | BO-1 | Must |
| BR-03 | A person can see and change only their own data. No person can see another person's data, including the owner through the app. | BO-2 | Must |
| BR-04 | A person's room, journal, music links, playlists and preferences are stored on the server so they are the same on every device they sign in to. | BO-3 | Must |
| BR-05 | A person can sign out, and the device keeps no readable copy of their data after that. | BO-2 | Must |
| BR-06 | A person can reset a forgotten password by email. | BO-4 | Must |
| BR-07 | A person can download a complete copy of their data in a standard, readable format. | BO-4 | Must |
| BR-08 | If the person used the browser prototype, their saved data can be moved into the account once, without loss. | BO-4 | Should (Must if DEC-05 = yes) |
| BR-09 | A person can delete their account and all of their data. | BO-2, BO-4 | Could |
| BR-10 | A person can choose to store notes and journal text scrambled with their own passphrase. | BO-2 | Pending DEC-01 |
| BR-11 | The app can be used by the pilot group by 22 Jan 2027. | BO-5 | Must |

## 7. Business rules

These are rules the business has already set. They apply to every feature.

| ID | Rule |
|---|---|
| RULE-01 | Public sign-up is closed. Only invited email addresses can create an account. |
| RULE-02 | A book or film needs a title. All other fields are optional. |
| RULE-03 | Stars are 0 to 5. |
| RULE-04 | An item is "now" (reading or watching) or "done" (read or watched). Marking an item done records the finished date. |
| RULE-05 | A person can save up to 12 music links. Each link needs a video or playlist ID. |
| RULE-06 | Pomodoro length is 5 to 60 minutes; default 25. Music volume is 0 to 100; ambient volume is 0 to 1. |
| RULE-07 | The plant garden shows one plant on the 1st of each month after the first-use date, up to 12 a year, reset each January. Exact counting rule is pending DEC-04. |
| RULE-08 | Titles, notes and journal text are shown as plain text. No content from one person is shown as code to another. |
| RULE-09 | Passwords are handled only by the account service. The app never stores or logs them. |
| RULE-10 | The export is a copy of the person's own data and nothing else. |

## 8. Success measures

| Measure | Target | How measured | When |
|---|---|---|---|
| Access control | 0 pass-throughs: an uninvited email cannot create an account | Test with uninvited email | Sprint 1 review |
| Data isolation | 0 cases where user A can read or change user B's rows | Two-account tests on every data type | Sprint 1 and release |
| Cross-device | Item added on device 1 appears on device 2 within 5 seconds of sign-in | Manual test with two devices | Sprint 1 review |
| Import completeness | 100% of prototype data present after import (if DEC-05 = yes) | Compare counts and spot-check 10 items | Sprint 2 review |
| Recovery | Reset email arrives and works in under 10 minutes for 10 out of 10 test attempts | Test run | Sprint 2 review |
| Pilot use | At least [N] of the invited pilot users save an item in week one | App usage check | 22 Jan 2027 |
| Satisfaction | Pilot users rate the experience at least [X] out of 5 | Short survey | 22 Jan 2027 |

The targets in square brackets are for the sponsor to set.

## 9. Assumptions

- The owner invites people by hand, one at a time, at launch.
- The prototype has few or no real users; this is confirmed in DEC-05.
- Supabase (or the chosen account service) meets the access rules without a separate application server.
- Users have email access to receive invitations and resets.

## 10. Constraints

- Launch to the pilot group on 22 Jan 2027.
- Small team; limited time over the holiday period.
- Data is personal; the product must not analyse or share it.
- Passphrase encryption, if approved, cannot be recovered by the owner or the company.

## 11. Out of scope

- Public registration, social sign-in, and sharing between users.
- Mobile apps and offline use.
- Paid features, payments and subscriptions.
- Admin dashboard inside the app (the account service's dashboard is used).

## 12. Business risks

| Risk | Effect on business | Response |
|---|---|---|
| Privacy failure (data shown to the wrong person) | Loss of trust; the product fails its main purpose | Isolation tests on every release; review of access policies before pilot |
| Users forget passphrase (if encryption approved) | Users lose data they cannot get back | Clear warning at set-up; decision DEC-01 before build |
| Import damages prototype data | Trust loss for early users | Test on a copy; keep local copy until import is confirmed |
| Scope growth delays the pilot | Pilot moves; team stretched | Must and Should split; sponsor approval for any addition |

## 13. Dependencies

- Decisions DEC-01 to DEC-05 (see requirements breakdown).
- Account service set up and billing plan chosen.
- Email delivery for invitations and resets.

## 14. Approval

| Role | Name | Decision | Date |
|---|---|---|---|
| Sponsor | [ ] | Approve / Reject | [ ] |
| Business Analyst | [ ] | Approve / Reject | [ ] |
