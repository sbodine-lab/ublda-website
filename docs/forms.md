# Website forms

The site has four forms of its own: membership (`/join`), consulting (`/consulting/apply`), partners (`/partnerships`) and contact (`/contact`). Every entry becomes a row in a private Google Sheet called "UBLDA website forms" in Sam's U-M Drive. Partner, contact and consulting entries also send Sam an email. Membership sign-ups do not.

The Sheet is not shared with anyone and its address is not in this repository, because the repository is public.

## Membership

Joining asks for a name and uniqname, then year, then major. Year and major are buttons, and "Other" opens a box to type in. The majors are the `majors` list in `siteForms.ts`.

The Sheet's script has no major column for members and still requires a school, so the major goes in the School column (`column` in `siteForms.ts`). Rows from earlier in December 2026 say "Not asked" for both, and older rows hold a school.

Joining is the only way to sign up. Rows in the Membership tab marked "Email list only" came from a home page box that was removed in December 2026. Keep them and add those people to the MCommunity group with everyone else.

## How it fits together

- `src/lib/siteForms.ts` holds the questions, the thank-you text and the web app address.
- `src/features/equator/JoinPage.tsx` shows the two ways to join and opens the form for the one picked. `/join?program=membership` and `/join?program=consulting` open one straight away.
- `src/features/equator/GuidedForm.tsx` draws the membership and consulting forms. The `steps` list in `siteForms.ts` sets what is on each screen.
- `src/features/equator/MemberCard.tsx` is the white card that appears once someone starts typing in the membership form. Year gives it a shape and major its colours, both set in `cardLooks.ts`. A new major in the form needs colours in `majorColors` there, and a test fails until it has them. The black consulting card is kept in the code for people who make the team, but no page shows it. Its moving gradient is in `cardGradient.ts` and loads only then. Browsers without WebGL show a plain gradient instead.
- `src/features/equator/Welcome.tsx` is what a new member sees. Their card stays on the page and "Save your card" makes a picture of it with `cardPicture.ts`. The picture is drawn in the browser and nothing is sent. The consulting form has no card, because sending it only shows interest.
- `src/features/equator/SiteForm.tsx` draws the partner and contact forms. A link such as `/contact?topic=speaker` skips the topic question.
- `src/features/equator/useSend.ts` sends every form. It gives up after a minute without an answer. An entry Google turned away is sent again twice by itself (`sendForm` in `siteForms.ts`), which is safe because the script saves an identical entry once.
- `src/lib/drafts.ts` keeps unsent answers while the tab stays open, so leaving a form and coming back loses nothing. A sent form is forgotten. Someone who leaves while a form sends finds out how it went when they come back (`useSend.ts`). Nothing is saved on the device.
- The hidden field in `FormParts.tsx` catches bots. A browser can fill it for a real person, so the page empties it and asks them to press the button again.
- `src/lib/recruiting.ts` holds the recruiting timeline and the Meet the Clubs dates.
- `google-apps-script.js` is a copy of the script attached to the Sheet. It checks each entry again and adds one row. It never returns anything from the Sheet.

The web app address is public by design. Anyone who has it can add a row, as with any public form, but nobody can read, change or remove one.

## Opening consulting applications

Set `APPLICATIONS` to `true` in `src/lib/siteForms.ts` and publish the site. The form then asks the application questions and `/join` calls it the consulting application. It goes back to the interest form by itself once rush is over (`RUSH.over` in `src/lib/recruiting.ts`). Entries keep going to the Consulting tab. Check the wording of the questions first. The line that says when applications open (`applicationsLine` in the same file) and the button on `/join` change with the switch. The privacy policy already names what the application asks for, so change it only if the questions change.

## Connect with our team

There is no booking or request form. `src/features/equator/CoffeeChats.tsx` shows members on the home page with their contacts, and visitors write to them directly. Nothing is collected.

Everyone in `content.ts` (the board) and `consultingTeam.ts` (the analysts) appears with their U-M email and LinkedIn.

## Changing a question

Labels and hints can change freely. If you add or rename a field:

1. Change it in `src/lib/siteForms.ts` and in the `FORMS` list in `google-apps-script.js`. `npm test` fails if the two disagree.
2. Open the Sheet, choose Extensions, then Apps Script. Paste in the new file and save. A long answer also needs the same limit in both files (`max` and `LIMITS`).
3. Choose Deploy, then Manage deployments, edit the current one and pick New version. This keeps the same address.
4. Add the new column heading to the Sheet tab in the same position. The script writes in the order of its list.

Update the lists in `src/features/equator/Privacy.tsx` too. The privacy policy names what each form asks for.

## What still runs

The live site is on GitHub Pages, which only serves files. These run there: the four forms above, the anonymous feedback box on `/resources`, the unsubscribe form (`docs/mailing-list.md`) and the visitor counts (`docs/visitor-counts.md`).

`src/lib/rsvpStatus.ts` runs only while an event with `promote` is coming up.

The email route from when the site ran on Vercel, the fall 2026 application dates and the links to the two fall 2026 forms are in `archive/`. Nothing on the site uses them.

## Checking that it works

Submit a form with the name TEST, confirm the row appears and then delete the row. If a form shows "That didn't save", open Apps Script and look at Executions.
