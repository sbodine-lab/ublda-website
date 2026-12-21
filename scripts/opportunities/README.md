# Keeping the opportunities page current

Everything on `/opportunities` comes from `src/features/equator/opportunities.json`. The page sorts itself: the Closing soon list is built from each entry's `deadline`, and a passed "Apply by" date shows as closed without an edit.

## Monthly refresh

1. Run `npm run opportunities:check`. It tests every link and lists passed deadlines, unconfirmed dates and entries nobody has re-read in 60 days.
2. For each flagged entry, open the program page, update `when`, `deadline` and `get`, set `checked` to today and remove `verify` once the dates are confirmed. Delete entries that have ended.
3. Read the hub pages in `sources.json` for new programs. Entries marked `needs_browser` refuse scripts and must be opened in a browser.
4. Add a new program only if it was confirmed on the organization's own page.

## Fields

`id`, `name`, `org`, `category`, `hook` (3 to 6 words), `summary` (one sentence), `writeup` (2 to 3 sentences in our words), `who`, `get`, `when` (label), `deadline` (YYYY-MM-DD, optional), `url`, `applyUrl`, `links` (up to 3 quick links), `logo`, `logoDark`, `mark` (short text for the tile when there is no logo), `note` (one good to know line), `verify` (dates not confirmed), `featured` (order in the top carousel), `checked` (date last read).

Categories: Internships and programs, Scholarships and awards, Conferences and events, Build something, Here at Michigan, The business case.

## Writing rules

Plain and factual. No italics, no em dashes, no Oxford commas. Never state an amount or date that is not on the official page.

## Photos

Cards use the organization's logo, not stock photos. Add a photo only when the organization has given permission or published it for press use, and record the source in `public/prints/credits.txt`.

Do not use the Block M or any U-M or Ross logo. Michigan listings use a text mark.
