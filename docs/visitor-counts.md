# Visitor counts

The site counts visits with its own small tool. Totals go to a private Google Sheet called "UBLDA website visitors" in Sam's U-M Drive. `ublda.org/admin` opens the private page that shows them.

## What is counted

One row per day for each of these, with a number beside it:

- views of each page
- visits by source, from a fixed list such as Google, Instagram or LinkedIn
- visits by phone, tablet or computer
- each kind of form sent

The totals are separate, so a page cannot be matched to a source or device. A visit starts when someone arrives from outside the site. The same person coming back later is another visit.

`/resources` and the pages under it are one total, because which disability resources get read can be sensitive.

Never add an IP address, visitor ID, cookie, exact time, full referring address, search words or form answers. The privacy policy (`/privacy`) says none of these are kept. If what is counted changes, change that page in the same pull request.

Nothing is sent when a browser has Do Not Track or Global Privacy Control on. Totals older than 25 months are deleted automatically.

## Who can see it

Sam, after signing in with a U-M Google account. To let someone else in, add their U-M address to the "Who can view" tab of the Sheet. To remove them, delete it.

The address of the page is public but useless without access. The script checks the signed-in account each time it is opened and each time it loads numbers.

## How it fits together

- `src/lib/visitCounts.ts` decides what to send and sends it. `App.tsx` calls it for pages and `useSend.ts` for forms.
- `visitor-counts/Code.js` is a copy of the script attached to the Sheet.
- `visitor-counts/Dashboard.html` is a copy of the private page.
- `tests/visit-counts.test.ts` runs the script against a stand-in for Google.

## Updating the script

1. Open the Sheet, choose Extensions, then Apps Script. Paste in the changed file and save.
2. Choose Deploy, then Manage deployments. Edit both "Collect" and "Dashboard" and pick New version. This keeps the addresses the same.

| Deployment | Runs as | Who has access |
| --- | --- | --- |
| Collect | Me | Anyone |
| Dashboard | Me | Anyone within University of Michigan |

A new form needs a name in `FORM_NAMES` in `Code.js`. `npm test` fails until it has one.
