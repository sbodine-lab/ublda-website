# Photo logo

The logo in "Why join UBLDA?" on the home page is made of club photos and shows a different mix on every visit.

- `src/features/equator/photoLogo.json` has the 23 `pieces` of the logo, the `photos` and 12 `mixes`. A mix lists the photo for each piece and where the whole photo lies behind it.
- `public/team/logo/set/<photo>-<piece>.webp` is a photo cut for one piece. `<photo>.webp` is the whole photo that opens.
- `src/features/equator/photoMixes.ts` picks the mix. The browser remembers the last 8 it showed, which the privacy page mentions.
- `src/features/equator/photoPace.ts` decides how the logo builds. It takes 2.7 seconds for someone who slows down there on a first visit and 1.9 seconds for someone moving on, returning or on a slow device. Shorter builds felt snappy and 3.5 seconds felt slow. The plain logo stands until every photo has loaded. With reduced motion nothing moves.
- Mixes are fixed because each one was checked by eye. In a mix no photo or moment appears twice, no face is cut and the same person never appears more than five times.

Only photos where everyone looks good and at ease belong here: open eyes, a clear expression, no backs of heads and nobody caught in the middle of a word. All photos share one light grade, matched on skin, white walls, brightness and color. Faces aren't retouched.

To add photos, make the pieces, photos and mixes again with the scripts in the club's project files and look at every mix. Follow the rules for which photos can be published.

The files right in `public/team/logo` belong to the first version with 27 photos.
