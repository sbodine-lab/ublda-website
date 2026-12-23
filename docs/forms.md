# Website forms

The site has four forms of its own: membership (`/join`), consulting (`/consulting/apply`), partners (`/partnerships`) and contact (`/contact`). Every entry becomes a row in a private Google Sheet called "UBLDA website forms" in Sam's U-M Drive. Partner, contact and consulting entries also send Sam an email. Membership sign-ups do not.

The Sheet is not shared with anyone and its address is not in this repository, because the repository is public.

## Membership

Joining asks for a name and a uniqname only. The Sheet's script still needs a year and a school, so `sends` in `siteForms.ts` fills both with "Not asked". To ask again, add the field to `membership.fields` and `steps` and take it out of `sends`. The script doesn't need to change.

## Email list

`EmailList.tsx` is a one-box sign-up on the home page. It asks for a uniqname and adds a row to the Membership tab with "Email list only" as the year and school. Nobody is emailed. Add those people to the MCommunity group along with new members.

## How it fits together

- `src/lib/siteForms.ts` holds the questions, the thank-you text and the web app address.
- `src/features/equator/JoinPage.tsx` shows the two ways to join and opens the form for the one picked. `/join?program=membership` and `/join?program=consulting` open one straight away.
- `src/features/equator/GuidedForm.tsx` draws the membership and consulting forms. The `steps` list in `siteForms.ts` sets what is on each screen. The member card appears once someone starts typing.
- `src/features/equator/SiteForm.tsx` draws the partner and contact forms. A link such as `/contact?topic=speaker` skips the topic question.
- `src/features/equator/useSend.ts` sends every form.
- `src/lib/recruiting.ts` holds the recruiting timeline and the Meet the Clubs dates.
- `google-apps-script.js` is a copy of the script attached to the Sheet. It checks each entry again and adds one row. It never returns anything from the Sheet.

The web app address is public by design. Anyone who has it can add a row, as with any public form, but nobody can read, change or remove one.

## Opening consulting applications

Set `CONSULTING_APPLICATIONS_OPEN` to `true` in `src/lib/siteForms.ts` and publish the site. The form then asks the application questions. Entries keep going to the Consulting tab. Check the wording of the questions first, along with the "not open yet" lines in `src/pages/Consulting.tsx`.

## Coffee chats

There is no booking or request form. `src/features/equator/CoffeeChats.tsx` shows members on the home page with their contacts, and visitors write to them directly. Nothing is collected.

Everyone with a `linkedin` or `email` in `content.ts` (the board) or `consultingTeam.ts` (the analysts) appears. Add either one only once the person says yes. Remove it to take someone off.

## Changing a question

Labels and hints can change freely. If you add or rename a field:

1. Change it in `src/lib/siteForms.ts` and in the `FORMS` list in `google-apps-script.js`. `npm test` fails if the two disagree.
2. Open the Sheet, choose Extensions, then Apps Script. Paste in the new file and save.
3. Choose Deploy, then Manage deployments, edit the current one and pick New version. This keeps the same address.
4. Add the new column heading to the Sheet tab in the same position. The script writes in the order of its list.

Update the lists in `src/features/equator/Privacy.tsx` too. The privacy policy names what each form asks for.

## Checking that it works

Submit a form with the name TEST, confirm the row appears and then delete the row. If a form shows "That didn't save", open Apps Script and look at Executions.
