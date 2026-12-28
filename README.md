# UBLDA website

The site for Undergraduate Business Leaders for Diverse Abilities at Michigan Ross, live at https://ublda.org. This page is the handover guide: how to run the site, where things are and how to change them.

It is a React app built with Vite and TypeScript. GitHub Pages serves the built files. There is no server and no database. Forms and visitor counts go to private Google Sheets through two small Google scripts.

## Run it on your computer

You need Node 22 and npm.

```sh
npm ci            # install the exact packages in package-lock.json
npm run dev       # http://localhost:5173, updates as you edit
npm test
npm run lint
npm run build     # type check, then build into dist/
```

`npm run dev` and the published site send forms to the same private Sheets. To try a form, use the name TEST, then delete the row.

To see the site exactly as it is published:

```sh
npm run build
node --experimental-strip-types scripts/prepare-github-pages.mjs
npx vite preview
```

## Publish

Every push to `main` runs `.github/workflows/deploy-pages.yml`, which tests and builds the site, opens every page in a browser and then publishes it. Work on a branch, open a pull request and merge it once Checks (`.github/workflows/checks.yml`) passes.

To undo a bad change, open its pull request on GitHub, choose Revert and merge the new pull request. That publishes the previous version again.

`scripts/prepare-github-pages.mjs` runs after the build. It writes one HTML file per page with its own title, description and link preview, plus `404.html`, `sitemap.xml` and the content policy from `vercel.json`. GitHub Pages can't send custom headers, so the policy is a tag in each page. The other headers and the rewrites in `vercel.json` do nothing on GitHub Pages.

`public/CNAME` keeps the ublda.org address. Don't delete it.

## Where things are

| Folder | What it holds |
| --- | --- |
| `src/main.tsx`, `src/App.tsx` | Start of the app and the addresses outside the main site, such as `/table` and `/unsubscribe`. |
| `src/features/equator/` | The public site. `EquatorSite.tsx` is the frame around every page. Each page has its own file. |
| `src/features/equator/scenes/` | What moves as someone scrolls the home, about and consulting pages. A scene that clears a section away takes everything in it, never a list of names, or a line added later stays on the screen. |
| `src/features/equator/stories/` | The 3D stories. `models/` has one model for each speaker, event and scene. `copy.ts` has the speaker stories' words. |
| `src/features/equator/sky/` | The hour, weather and moon behind the Ross picture. |
| `src/pages/Consulting.tsx` | Every UBLDA Consulting page. |
| `src/pages/Table.tsx` | The recruiting table screen at `/table`. Nothing links to it. |
| `src/lib/` | Dates, events, forms, addresses and visitor counts. |
| `public/` | Photos, fonts and other files, published as they are. The small fonts in `fonts/latin` are made by `scripts/subset-fonts.py`. |
| `scripts/` | Build steps and checks. |
| `tests/` | Tests for the data, forms, addresses and writing rules. |
| `google-apps-script.js`, `visitor-counts/` | Copies of the two Google scripts. Changing them here changes nothing until they are pasted into the Sheet. |
| `studio-src/` | Sources for the club film. The site doesn't use them. |
| `archive/` | Pages, checks and an email route from earlier versions. The site doesn't use them. |


## Change the content

| To change | Edit |
| --- | --- |
| Board members | `board` in `src/features/equator/content.ts` |
| Consulting analysts | `src/lib/consultingTeam.ts` |
| Headshots | `public/team/first-last.webp`, named after the person |
| Recruiting dates and the recruiting contact | `src/lib/recruiting.ts` |
| Events | `src/lib/events.ts`. With `promote`, `startsAt` and `endsAt` set, an event also gets the banner and popup, which stop when it ends. |
| Event recaps | `src/features/equator/recaps.ts`, plus a model in `stories/models/` |
| Speakers | `src/features/equator/speakerProfiles.ts` and `stories/copy.ts` |
| Opportunities | `src/features/equator/opportunities.json`. Read `scripts/opportunities/README.md` first. |
| Disability resources | `resourceList.ts` and `resourceGuides.ts` in `src/features/equator/` |
| Weekly picks on "Did you know?" | `src/features/equator/didYouKnow.ts` |
| Form questions | `src/lib/siteForms.ts`. Read `docs/forms.md` first. |
| Page titles | `src/lib/pageTitles.ts` |
| Descriptions in search results and link previews | `src/lib/routeMeta.ts` |
| Pictures in link previews | `scripts/share-cards/make.mjs` draws them. Run it after adding a speaker or a recap. |
| Menu | `src/features/equator/menuPages.ts` |

## Add a page

1. Write the component in `src/features/equator/` and add it to `PAGES` in `pages.ts`.
2. Add its address to `src/lib/publicRoutes.ts`.
3. Add its title to `src/lib/pageTitles.ts` and its description to `src/lib/routeMeta.ts`.
4. Add it to `PAGE_FILES` in `scripts/prepare-github-pages.mjs`, so its code is preloaded.
5. Import its stylesheet in `styles.ts`, above `equator.css`. All the stylesheets load together and later ones adjust earlier ones, so the order matters.
6. Link to it from `menuPages.ts` or from another page.

`tests/site-map.test.ts` fails if one of these is missed. When a page moves, add its old address to `MOVED` in `src/lib/publicRoutes.ts`.

## Pages drawn at build

On a slow phone network the site's code takes seconds to arrive. So `scripts/prepare-github-pages.mjs` draws every page once, without a browser, and writes its words, pictures and first styles into its HTML file. People can read, scroll, type and follow links right away. When the code arrives, `src/lib/takeOver.ts` puts the working page in its place and keeps what the reader was doing.

This only works if a page can be drawn without a browser:

- While a component draws, don't read `window`, `document`, `matchMedia` or storage. Read them in an effect, or with `useSyncExternalStore` and a value for the server.
- Something that depends on the time or on chance can differ from the file. It changes when the code arrives, so keep it away from the first screen. The sky and the picks on `/opportunities` are the exceptions: their pages hold every version, and `sky/opening.ts` and `catalogOpening.ts` keep the right one before anything shows.
- An arrival animation on the first screen should skip parts that are `alreadySeen` (`src/lib/firstLook.ts`), or it plays twice.

If a page can't be drawn, the build stops and names it. `npm run dev` doesn't use any of this, so check a new page with the commands under "To see the site exactly as it is published".

## Slow and dropped connections

- **Order:** words, fonts and the picture at the top come first, then the code of the page. The code that moves things with the scroll and draws the live pictures comes last (`SCENES` in `scripts/prepare-github-pages.mjs`), so nobody waits for it to press a button. Pages fetched ahead wait behind everything else (`quietAhead` in `vite.config.ts`).
- **Lost files:** `src/lib/early.ts` asks again for code and pictures that didn't arrive. Once the page works, wrap anything that loads later in `insist` or `bring` (`src/lib/insist.ts`). They ask again for about two minutes, also on a line that went silent. `src/lib/outdated.ts` reloads a page only when an update took its code away.
- **Live drawings:** everyone gets them, also on 2G. Slow lines and small devices get light copies of the pictures (`src/features/equator/lighter.ts`), and slow graphics cards draw a picture in bands (`parts.ts`). After changing a picture in `public/film` that a drawing reads, run `python scripts/images/light.py`. A test fails if a copy is missing.
- **Second visits:** GitHub Pages makes browsers fetch every file again after each update. So `src/lib/keepFiles.ts` keeps the code and fonts on the device and `public/sw.js` hands them back. It does the same with the pictures of the live drawings, which have a version in their address. Other pictures always come from the network, and so does a page. The page someone read before opens from the device only if the line is gone or says nothing for four seconds. To turn it off for everyone, set `KEEP` to `false` in `keepFiles.ts` and publish. Leave `public/sw.js` where it is.
- **New photos:** one that is shown well below its full size gets a smaller copy. Add it to `scripts/images/smaller.py` and `src/features/equator/photoSizes.ts`.

## Switches

- `APPLICATIONS` in `src/lib/siteForms.ts` turns the consulting interest form into the application. See `docs/forms.md`.
- `KEEP` in `src/lib/keepFiles.ts` keeps the code and fonts on the visitor's device. See "Slow and dropped connections".
- `FILM_READY` in `src/features/equator/Home.tsx` shows the club film on the home page once there is one.

## Look at one version of a changing picture

The Ross picture at the top of the home page and the footer of every page follow the hour and the weather. Add one of these to the address to hold them still:

- `?sky=night-snow` picks the light and the weather, on any page. The words it knows are in `sky/overhead.ts`. `day-winter` shows deep snow and sunshine (`sky/winterBreak.ts`). `day-spring`, `day-leafy` and `day-bare` change the trees. How the footer works is in `docs/design/equator/footer.md`.
- `?hero=glass`, `?hero=wall` or `?hero=offices` picks another picture for the home page. How the one visitors see works is in `docs/design/equator/ross-court.md`.

## Addresses nothing links to

- `/table` is for a laptop at a recruiting table.
- `/admin` opens the private visitor counts.
- `/unsubscribe` opens the mailing list removal form.
- `/links` is in the Instagram bio and on older signs. It goes to the home page.
- `/panelslideshow` is the slides from the December 3 panel.

## Checks

- `npm test` covers the listings, forms, dates, addresses and writing rules.
- `npm run check:pages` opens every page as it is about to be published, on a phone without 3D and on a laptop with it. It fails on errors, missing files, broken pictures, 3D scenes that can't be drawn, pages wider than the screen, words that lie on top of other words anywhere on the way down, panels on /join that don't line up and a menu or form that doesn't work. It needs the build and the prepare step first and takes about three minutes. Pull requests and the deploy run it, so a broken page never goes live. `npm run check:pages -- /join` opens one page.
- `node --experimental-strip-types scripts/audit-public-accessibility.mjs http://localhost:4173 outputs/a11y` runs axe on every page while the preview is running. It opens the Chrome on your computer.
- `scripts/unused-css/` finds styles that nothing uses (`find.mjs`), deletes them (`remove.mjs`) and checks that no page looks different after a change to the stylesheets (`compare.mjs`). Each file starts with how to run it.
- Look at each change on a phone, with reduced motion turned on and with only the keyboard.

`audit-consulting-accessibility.mjs` and `audit-scroll-performance.mjs` work the same way.

## Rules to keep

- **Writing:** short and plain, person-first language, no em dashes and no Oxford commas. `tests/copy-style.test.ts` holds a list of words to avoid.
- **Accessibility:** WCAG 2.2 AA everywhere. The rules are in `docs/accessibility/2026-12-22-wcag-22.md`.
- **Privacy:** everything in this repository is public. Never commit passwords, private Sheet links, form answers or a person's details without their OK. If a form, a stored preference or an outside service changes, change `/privacy` in the same pull request. See `docs/privacy.md`.
- **Photos:** use only photos the club took or has permission to use and record credits in `public/prints/credits.txt`. Don't use the Block M or any U-M or Ross logo.

## If something breaks

The live site, its forms and its domain are checked every morning. A problem opens a GitHub issue. What to do for each one is in [When something breaks](docs/when-something-breaks.md).

## Accounts a new webmaster needs

Ask the current co-presidents for access. Don't write passwords here.

- GitHub: the repository, its Actions and its Pages settings.
- The ublda.org domain: the GoDaddy account it is registered in, its DNS records and the card that renews it each December.
- The U-M Google account that owns the two Sheets, their Apps Script projects, the older Google Forms and the unsubscribe form. They stop working if that account closes, so move them before the owner graduates. U-M cuts a graduate's storage to 15 GB and later deletes accounts over that.
- The UBLDAMembers email group on MCommunity: at least two owners. It expires unless an owner renews it.

## Each semester

1. Update the board, analysts, headshots and recruiting contact.
2. Update `src/lib/recruiting.ts` and the wording on `/join` and `/consulting/apply`.
3. Add new events and move past ones to recaps.
4. Submit each form with the name TEST and delete the row.
5. Check on the repository's Actions page that the daily check and the weekly opportunities report still run. GitHub turns them off after 60 days without activity.
6. Add dates that need someone, such as the email group's renewal, to `scripts/watch/dates.mjs`.
7. Update packages with the Dependabot pull requests.

## More guides

- [When something breaks](docs/when-something-breaks.md)
- [Forms](docs/forms.md)
- [Visitor counts](docs/visitor-counts.md)
- [Privacy](docs/privacy.md)
- [Speaking and reading aloud](docs/speech.md)
- [Mailing list removals](docs/mailing-list.md)
- [Accessibility](docs/accessibility/2026-12-22-wcag-22.md)
- [Opportunities](scripts/opportunities/README.md)
- [Speaker stories](docs/design/speaker-stories.md) and [roadmap](docs/design/roadmap.md)
- [How we write about disability](docs/design/messaging.md)
