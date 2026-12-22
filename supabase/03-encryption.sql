-- Quiet Hours: add encryption support. Run once in the Supabase SQL editor,
-- after quiet-hours-supabase.sql. Safe to run twice.

alter table public.profiles
  add column if not exists enc_salt text,    -- random salt for the passphrase (not secret)
  add column if not exists enc_check text;   -- a scrambled test phrase, used to check the passphrase

-- Notes (items.notes) and journal text (journal_entries.body) then hold scrambled text that
-- starts with "enc1:". No other change is needed: the passphrase and the key never leave the browser.

-- Make the API notice the new columns right away
notify pgrst, 'reload schema';
