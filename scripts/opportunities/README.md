# Keeping the opportunities page current

Everything on `/opportunities` comes from `src/features/equator/opportunities.json`. The page sorts itself: the Closing soon list is built from each entry's `deadline`, and a passed "Apply by" date shows as closed without an edit.

## Monthly refresh

1. Run `npm run opportunities:check`. It tests every link and lists passed deadlines, unconfirmed dates and entries nobody has re-read in 60 days.
2. For each flagged entry, open the program page, update `when`, `deadline` and `get`, set `checked` to today and remove `verify` once the dates are confirmed. Delete entries that have ended.
3. Read the hub pages in `sources.json` for new programs. Entries marked `needs_browser` refuse scripts and must be opened in a browser.
4. Add a new program only if a business student could use it. Leave out lab research, clinical and engineering-only programs. It must be confirmed on the organization's own page.

## Fields

`id`, `name`, `org`, `type` and `fields` (see below), `michigan` (true when it is run at U-M or by the State of Michigan), `hook` (3 to 6 words), `summary` (one sentence), `writeup` (2 to 3 sentences in our words), `who`, `get`, `when` (label), `deadline` (YYYY-MM-DD, optional), `url`, `applyUrl`, `links` (up to 3 quick links), `logo`, `logoDark`, `mark` (short text for the tile when there is no logo), `note` (one good to know line), `verify` (dates not confirmed), `featured` (kept for reference, not shown), `starts` and `ends` (YYYY-MM-DD), `place` and `dates` (for the Go in person list and calendar files), `pay` (short, such as "$20 an hour"), `opens` (YYYY-MM-DD the next application opens, only if published), `open` (Disabled students, Everyone, Specific disability or U-M students), `only` (the group it is limited to, written to follow "For"; required for a specific disability), `general` (true for a business program with no disability or accessibility focus), `photo` (see Photos), `checked` (date last read).

`type` is what it is: Internships and jobs, Fellowships and mentoring, Scholarships and grants, Case competitions, Contests, Startup programs, Events, Classes and groups or Reading.

`fields` lists the careers it leads toward: Consulting, Finance and accounting, Marketing and media, Operations and HR, Tech, Startups, Health care, Government and law or Nonprofits and social impact. Leave the list empty when it suits any field. Tag a field only when the organization's page supports it. A test fails if a field drops below four listings.

The opening view (`OpportunityCatalog.tsx`) uses lists of ids. Past entries drop out by themselves, so check those lists during the refresh. Set `open` from the program's own eligibility rules and never from who it seems aimed at.

## Writing rules

Plain and factual. No italics, no em dashes, no Oxford commas. Never state an amount or date that is not on the official page.

## Photos

Cards use the organization's logo or a text mark. Add a `photo` only when it shows that program or its actual event and one of these is true:

- It is under CC BY, CC BY-SA or CC0. Check the license on the photo's own page. NC and ND licenses are not allowed.
- It is a U.S. government image in the public domain.
- The organization gave permission or published it for press use.

Never use stock photos, AI images, photos copied from a program's website or photos where an identifiable minor is the subject. Save it uncropped to `public/opportunities/photos/<id>.webp`, at most 1400 px wide and under 200 KB. The `photo` object has `src`, `width`, `height`, `alt`, `credit`, `license`, `licenseUrl`, `url` (the page it came from) and `caption` (event and year). In `alt`, describe what is visible without guessing at anyone's identity or disability. Add the credit to "Opportunities photos" in `public/prints/credits.txt`.

Do not use the Block M or any U-M or Ross logo. Michigan listings use a text mark.
