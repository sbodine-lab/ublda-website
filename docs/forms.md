# Website forms

The site has a coffee chat signup on the home page (see below) and four forms of its own: membership (`/join`), consulting (`/consulting/apply`), partners (`/partnerships`) and contact (`/contact`). Every entry becomes a row in a private Google Sheet called "UBLDA website forms" in Sam's U-M Drive. Partner, contact and consulting entries also send Sam an email. Membership sign-ups do not.

The Sheet is not shared with anyone and its address is not in this repository, because the repository is public.

## Email list

`EmailList.tsx` is a one-box sign-up on the home page. It asks for a uniqname and adds a row to the Membership tab with "Email list only" as the year and school. Nobody is emailed. Add those people to the MCommunity group along with new members.

## How it fits together

- `src/lib/siteForms.ts` holds the questions, the thank-you text and the web app address.
- `src/features/equator/GuidedForm.tsx` draws the membership and consulting forms a step at a time. The `steps` list in `siteForms.ts` sets the order.
- `src/features/equator/SiteForm.tsx` draws the partner and contact forms. A link such as `/contact?topic=speaker` skips the topic question.
- `src/features/equator/useSend.ts` sends every form.
- `src/lib/recruiting.ts` holds the recruiting timeline and the Meet the Clubs dates.
- `google-apps-script.js` is a copy of the script attached to the Sheet. It checks each entry again and adds one row. It adds rows, and the only thing it returns from the Sheet is the names of members taking coffee chats.

The web app address is public by design. Anyone who has it can add a row, as with any public form, but nobody can read, change or remove one.

## Opening consulting applications

Set `CONSULTING_APPLICATIONS_OPEN` to `true` in `src/lib/siteForms.ts` and publish the site. The form then asks the application questions. Entries keep going to the Consulting tab. Check the wording of the questions first, along with the "not open yet" lines in `src/pages/Consulting.tsx`.

## Coffee chats

`src/features/equator/CoffeeChats.tsx` shows a signup after "We are growing" on the home page. A visitor picks someone from the executive board or the consulting team and suggests a day and time. The time is a request, not a booking.

- **Who is on it:** everyone with an address in the "Coffee chat members" tab. Names must match the team page. Clear an address to take someone off. With nobody listed, the section does not appear. New people also need adding to `content.ts` or `consultingTeam.ts`.
- **Requests:** the member is emailed the suggested time and their reply goes to the student. Each request is a row in the "Coffee chats" tab.
- **Limits:** a student can send 3 requests a day and a member gets at most 8. Both numbers are at the top of `google-apps-script.js`.

Never test this with the live form, because it emails real people. `npm test` simulates every send.

## Changing a question

Labels and hints can change freely. If you add or rename a field:

1. Change it in `src/lib/siteForms.ts` and in the `FORMS` list in `google-apps-script.js`. `npm test` fails if the two disagree.
2. Open the Sheet, choose Extensions, then Apps Script. Paste in the new file and save.
3. Choose Deploy, then Manage deployments, edit the current one and pick New version. This keeps the same address.
4. Add the new column heading to the Sheet tab in the same position. The script writes in the order of its list.

Update the lists in `src/features/equator/Privacy.tsx` too. The privacy policy names what each form asks for.

## Checking that it works

Submit a form with the name TEST, confirm the row appears and then delete the row. If a form shows "That didn't save", open Apps Script and look at Executions.
