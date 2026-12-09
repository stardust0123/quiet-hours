# Quiet Hours

A personal room for books, films, a journal and music. Today it is a single HTML page that keeps data in the browser. This repo holds the documentation and database setup for the account-backed version, which stores each person's data on a server, locked to that person.

## Status

Draft. Planning documents are complete (v0.1, 9 Dec 2026). Build starts in Sprint 1 (14 to 25 Dec 2026).

## Repository layout

```
README.md
docs/quiet-hours/
  01-requirements-breakdown.md   Epics, user stories, sprint split, gaps, decisions log
  02-project-charter.md          Objectives, scope, milestones, risks, approval
  03-brd.md                      Business requirements and rules
  04-user-flows-bpmn.md          User flows and BPMN-style process models (Mermaid)
  05-srs.md                      Functional and non-functional requirements, data model, diagrams
  quiet-hours-build-spec.md      Checklist from the prototype for the real build
  quiet-hours-supabase.sql       Base schema, row level security, profile trigger
  quiet-hours-supabase-playlists.sql   Playlists table
  quiet-hours-supabase-encryption.sql  Encryption columns for profiles
```

## Setup (database)

Run these in the Supabase SQL editor, in this order:

1. `docs/quiet-hours/quiet-hours-supabase.sql`
2. `docs/quiet-hours/quiet-hours-supabase-playlists.sql`
3. `docs/quiet-hours/quiet-hours-supabase-encryption.sql` (only if the passphrase feature is approved, see DEC-01)

Then, in the Supabase project settings, turn off public sign-up. Accounts are created by invitation only. This setting is not in the SQL and must be checked by hand.

## Read first

Start with `docs/quiet-hours/05-srs.md` for what the system must do, and `01-requirements-breakdown.md` for the open decisions (DEC-01 to DEC-09) that still need answers.

## Open decisions

- DEC-01: Passphrase encryption for notes and journal? A forgotten passphrase means lost data.
- DEC-02: Account service (assumed Supabase Auth).
- DEC-05: Are there prototype users whose data must be imported?
