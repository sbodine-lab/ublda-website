# Photo logo

The logo in "Why join UBLDA?" on the home page is made of club photos and shows a different mix on every visit.

- `src/features/equator/photoLogo.json` has the 32 `pieces` of the logo, the `photos` and 16 `mixes`. A mix lists the photo for each piece and where the whole photo lies behind it.
- `public/team/logo/mix/<photo>-<piece>.webp` is a photo cut for one piece. `<photo>.webp` is the whole photo that opens.
- `src/features/equator/photoMixes.ts` picks the mix. The browser remembers the last 12 it showed, which the privacy page mentions.
- Mixes are fixed because each one was checked by eye. In a mix no photo, person's pose or moment appears twice, no face is cut and photos from one event stay apart. No piece shows the same photo in two mixes.

To add photos, make the pieces, photos and mixes again with the scripts in the club's project files and look at every mix. Follow the rules for which photos can be published.

The files right in `public/team/logo` belong to the first version with 27 photos.
