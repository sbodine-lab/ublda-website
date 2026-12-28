# Privacy policy

The page is `src/features/equator/Privacy.tsx`, live at `/privacy` and linked in the footer. Every sentence has to be true, so change it in the same pull request as a form field, a stored preference, an outside service or a visitor count, then move the date.

Requests come through `/contact?topic=privacy` as a contact entry with the topic "Privacy request". To answer one, find the person's rows in every tab of the "UBLDA website forms" Sheet, the older Google Forms responses, the unsubscribe Sheet and the notification emails.

## Unsent answers

A half-finished form keeps its answers in the open tab (`src/lib/drafts.ts`). They are never written to storage and go when the form is sent or the tab is reloaded or closed.

## Pages kept on the device

The site keeps its code, its fonts, the pictures of the live drawings and up to 60 pages that someone has read, so they open on a bad connection (`src/lib/keepFiles.ts`). Nothing about it is sent anywhere.

## Weather for the Ross picture

The picture at the top of the home page shows the hour, weather and moon in Ann Arbor to everyone (`src/features/equator/sky`).

- The sun and the moon are worked out on the device from the time. Nothing asks for the visitor's location.
- The visitor's browser asks `api.open-meteo.com` for the weather in Ann Arbor, with no cookies and no referrer, and only while the picture is on the screen or within one screen of it. It asks again after 30 minutes if the picture is still there. Open-Meteo sees the IP address. Its terms say the logs are deleted after 90 days.
- With Do Not Track or Global Privacy Control there is no request, and the hour alone decides the light. The same happens when Open-Meteo doesn't answer.
- Open-Meteo is free for non-commercial use, up to 10,000 requests a day from one address. Its data is CC BY 4.0, so the credit in `public/prints/credits.txt` has to stay.

## What the law asks for

Checked December 22, 2026. This is not legal advice.

- **Michigan:** no law requires a website privacy policy. Senate Bill 359 would create a privacy act but had not passed. A published policy has to match what the site does.
- **California (CalOPPA):** covers commercial sites that collect personal information from Californians. A student club's site is probably not one. The page covers the main points it asks for anyway.
- **GDPR:** a site being reachable from Europe is not enough for it to apply. It would need to target people there.
- **Cookie banner:** not needed, because the site sets no cookies and has no advertising or cross-site tracking.
- **CAN-SPAM:** covers commercial email. Club news mostly isn't, but every mailing should still carry a postal address and the unsubscribe link, and removals should be done within 10 business days.
- **U-M:** the name rules for student organizations cover websites. A voluntary organization can't put "University of Michigan" or "U-M" before its name.
- **ADA Title II web rule:** applies to public bodies such as U-M from April 26, 2027. Whether it reaches a student organization's own site is a question for U-M. See `docs/accessibility`.

Not needed today: terms of use (nothing is sold and there are no accounts) and a DMCA agent (visitors can't post anything).
