# When something breaks

Every morning `.github/workflows/watch.yml` checks the live site, the forms, the visitor counts and the domain. A problem opens a GitHub issue called "The website needs attention", which GitHub emails to the owner of the repository. The issue closes by itself once everything works.

To check right now, open Actions on GitHub, choose "Watch the live site" and then Run workflow.

## The site

Open the last "Deploy to GitHub Pages" run on the Actions page. If a recent change caused it, revert that pull request (see "Publish" in the README). If GitHub itself is down, https://www.githubstatus.com says so and the site comes back with it.

## Sign ups and other forms

People see "That didn't send" with an email address to write to, so nobody is told they joined when they didn't.

1. Open the "UBLDA website forms" Sheet. If it is gone, restore it from the trash in Google Drive within 30 days.
2. Choose Extensions, then Apps Script, then Executions. A failed run says why.
3. If the script asks for permission or the web app is missing, follow "Changing a question" in [forms.md](forms.md). A new web app address goes in `FORM_ENDPOINT` in `src/lib/siteForms.ts`.
4. Send an entry with the name TEST and delete its row.

If rows were deleted or changed by mistake, use File, then Version history in the Sheet.

"The script on the Sheet may differ" means someone changed the questions in one place only. Paste `google-apps-script.js` into the Sheet's script and publish a new version.

## Unsubscribe form and anonymous feedback form

These are Google Forms. Open the form, choose Publish options and accept responses again, without sign-in. If a form was deleted, make a new one and put its address in `src/lib/forms.ts`. Every past club email links to `/unsubscribe`, so fix that one first.

## Visitor counts

Nobody visiting notices this. See [visitor-counts.md](visitor-counts.md).

## Domain

ublda.org is registered at GoDaddy and renews by itself every December. If the card on file fails, GoDaddy emails the account's owner. Renew it there. An expired domain takes the site down and can be bought by someone else later.

"Points at" means the address records changed. They should be GitHub's four: 185.199.108.153, 185.199.109.153, 185.199.110.153 and 185.199.111.153.

## Secure connection

GitHub renews the certificate by itself about a month before it ends. If it hasn't, open Settings, then Pages in the repository, remove the custom domain, save it again and tick Enforce HTTPS.

## Coming up

A date in `scripts/watch/dates.mjs` is near. Do what it says, then change the date there to the next one.

## No email for months

GitHub turns off scheduled checks when a public repository has had no activity for 60 days. Open the Actions page, choose each workflow with a schedule and enable it again.
