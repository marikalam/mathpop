# MathPop: notes for Claude

The owner isn't a programmer: explain things in plain words, without code.

## Keeping families' data safe

Families' accounts, players, progress, stickers and purchases live in the
Supabase database (shared by PitchPop and MathPop).

- **Nightly snapshots.** Every night (10:17 UTC) `backup.take_snapshot()`
  copies every `public` table and `auth.users` into the private `backup`
  schema as `backup.<schema>_<table>__<YYYYMMDD>`, kept 14 days
  (`backup.snapshots` lists them). Apps and visitors can't read it.
- **Before any change to family data** (a migration that alters or drops a
  table or column, an update, a delete): take a fresh snapshot first with
  `select backup.take_snapshot();`.
- **Count before and after.** Before and after such a change, count the rows
  that matter (accounts, players, rounds, purchases) and check nothing
  disappeared that shouldn't have.
- **Try it first.** Run risky SQL inside `begin; ... rollback;` to see what it
  does before running it for real.
- **Never delete or overwrite family data without asking.** Tell the owner in
  plain words what would be removed and how many families it touches, and
  wait for a yes.
- **To undo a bad change,** copy the rows back from that day's snapshot table.

## Sync by family account, not by device

The owner wants everything a player does kept with the family account, so
it's the same on every phone and tablet they sign in on. Anything new that
remembers something about a player (progress, levels, scores, things they
built or unlocked) must sync through the account: add its storage key to
the list in `src/familySync.js` (or give it its own sync), keyed by player
id. Only things about the phone itself (sound on/off, the last screen
open, purchase status) stay on the device.

## Releasing

- Every change goes to TestFlight first (a push to main builds it).
- Submit to the App Store only when the owner says so.
- **When a version goes to Apple, update the App Store copy** on the website
  (the owner's "View as this family · App Store version" opens it): check
  out the commit that build was made from and run
  `VITE_STORE_LABEL="App Store <version>" npm run deploy:store`. If that
  commit is older than this note, copy `src/viewAs.js` and
  `src/ViewAsBanner.jsx` from main first.
- Never put private things (emails, keys, tokens) in this repository, which
  is public.
- **What's new.** When a version goes to Apple with things kids will notice,
  add its cards at the top of `RELEASES` in `src/WhatsNew.jsx` (new id,
  English and Japanese lines, real pictures in `public/whatsnew/`). Each
  child then sees a gold "What's new" button on the home card once.
