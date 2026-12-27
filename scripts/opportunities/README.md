# Keeping the opportunities page current

Everything on `/opportunities` comes from `src/features/equator/opportunities.json`. The page sorts itself: the Closing soon list is built from each entry's `deadline`, and a passed "Apply by" date shows as closed without an edit.

## How it stays current

- A listing leaves the page a week after its deadline or last day.
- Every Sunday, `opportunities-report.yml` opens each program's page and updates the "Opportunities report" issue.
- A weekly Claude run then follows `.claude/skills/update-opportunities/SKILL.md` and opens a pull request from an `opportunities/` branch. Anyone can follow the same steps by hand or with their own agent.
- `opportunities-update.yml` looks for the quotes in `proof.json` on each program's page. If every change is confirmed, it merges and publishes the pull request. If not, the weekly run takes out what could not be confirmed and tries it again the next week.

`facts.mjs` holds the rules, `read.mjs` opens pages, `verify.mjs` judges a change and `check.mjs` writes the report. Run the report yourself with `npm run opportunities:check`.

## Fields

`id`, `name`, `org`, `type` and `fields` (see below), `michigan` (true when it is run at U-M or by the State of Michigan), `hook` (3 to 6 words), `summary` (one sentence), `writeup` (2 to 3 sentences in our words), `who`, `get`, `when` (label), `deadline` (YYYY-MM-DD, optional), `url`, `applyUrl`, `links` (up to 3 quick links), `logo`, `logoDark`, `mark` (short text for the tile when there is no logo), `note` (one good to know line), `verify` (dates not confirmed), `featured` (kept for reference, not shown), `starts` and `ends` (YYYY-MM-DD), `place` and `dates` (for the Go in person list and calendar files), `pay` (short, such as "$20 an hour"), `opens` (YYYY-MM-DD the next application opens, only if published), `open` (Disabled students, Everyone, Specific disability or U-M students), `only` (the group it is limited to, written to follow "For"; required for a specific disability), `general` (true for a business program with no disability or accessibility focus), `photo` (see Photos), `checked` (date last read).

`type` is what it is: Internships and jobs, Fellowships and mentoring, Scholarships and grants, Case competitions, Contests, Startup programs, Events, Classes and groups or Reading.

`fields` lists the careers it leads toward: Consulting, Finance and accounting, Marketing and media, Operations and HR, Tech, Startups, Health care, Government and law or Nonprofits and social impact. Leave the list empty when it suits any field. Tag a field only when the organization's page supports it. A test fails if a field drops below four listings.

## Featured picks

`src/features/equator/opportunityPicks.json` holds the lists for the opening view, as ids. Past entries drop out by themselves. Every Monday each mosaic tile gets a new hand of up to five open picks and every visit shows another one, so a longer list of `ids` means more variety. The other sections move through everything that fits them, visit by visit. An id can be in one tile only. Picks that are removed from the listings are skipped, and a section that runs short refills by rule (`opportunityPicks.ts`). `npm test` checks that every pick fits its tile and the eligibility of its section. In `sums`, text before a `|` is a small label above the figure.

- `mosaic`: open to students without a disability and about disability or accessibility. `photo` needs a `photo` (see Photos), `logo`, `tint` and `wide` need a logo or `mark` that works on white and `sum` needs an entry in `big` or a single amount in `pay`.
- `atMichigan`, `programs` (only for people with disabilities) and `sums`.

Closing soon, Go in person, the counts and the full index build themselves from the listings.

## Eligibility

Set `open` from the program's own eligibility rules and never from who it seems aimed at.

## Writing rules

Plain and factual. No italics, no em dashes, no Oxford commas. Never state an amount or date that is not on the official page.

## Photos

Only sharp, high-quality photos go on the page. No photo is better than a weak one: the listing then shows its logo, and the featured tiles close up without a gap.

A `photo` has to pass all of these:

- **Subject.** It shows that program or its actual event.
- **Size.** The original is at least 2400 px wide and 1300 px high. Never enlarge a smaller one.
- **Look.** Open it at full size. Faces are in focus and well lit, the main subject is clear at once, and nothing is blurry, dark, yellow, cluttered or cut off. Backs of heads, slides, empty rooms and collages do not pass.
- **Rights.** It is under CC BY, CC BY-SA or CC0 on its own page, a U.S. government image in the public domain, or given by the organization for this use or for the press. NC and ND licenses are not allowed.

Never use stock photos, AI images, photos copied from a program's website or photos where an identifiable minor is the subject.

To add one, download the largest original and run `python3 scripts/opportunities/photo.py original.jpg <id>`. It refuses a photo that is too small or too soft, saves it uncropped in up to five widths and prints `src`, `width` and `height`. Then look at it on the page at laptop and phone size and set `focus` so faces stay in frame.

The `photo` object also has `alt`, `credit`, `license`, `licenseUrl`, `url` (the page it came from) and `caption` (event and year). In `alt`, describe what is visible without guessing at anyone's identity or disability. Add the credit to "Opportunities photos" in `public/prints/credits.txt`. When you remove a photo, delete its files and its credit.

`npm test` fails when a photo is too small or a file is missing.

Do not use the Block M or any U-M or Ross logo. Michigan listings use a text mark.
