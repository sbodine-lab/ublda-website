# The flight on the consulting pages

The consulting pages are one camera move. It climbs from the Ross courtyard
through a cloud, comes out above the others, sinks into white where the page's
text is and ends by looking down on Ross.

- `src/pages/consulting/flight/Flight.tsx` keeps one canvas behind the page and
  turns the scroll position into a place on the path. The same number plays the
  opening's words through `follow.ts`.
- `path.ts` holds the camera, and where the gap over Ross and the cloud under
  the words are.
- `shaders.ts` and `renderer.ts` work out a field of clouds once on the graphics
  card, then follow sight lines through it for each frame. Clouds are drawn
  smaller than the screen and laid over the rest. One hidden frame is timed at
  the start to decide how much smaller. A device that still falls behind gets
  fewer pixels, then pictures.
- Test on real hardware. Software drawing hides seams and pauses that show on a
  real graphics card.
- Nothing is drawn while the page's own colour covers the sky.

The Arc University question is `src/pages/consulting/arc/`. The chairs are laid
out by `studio-src/arc-seats/seats.mjs`, with at least one in every state. Every
chair faces Denver, and some places are left open and marked for wheelchairs.

## Pictures

- `ross-ground*` is Ross and its block from straight above. The steps are at the
  top of `studio-src/ross-above/render.py`. Keep the OpenStreetMap credit in
  `public/consulting/photos.txt`.
- `ross-above*`, `title-sky*` and `arc-seats*` are stills of the same scenes, for
  paused motion, Save-Data and devices without a graphics card. Make them again
  with `studio-src/consulting-stills.mjs` after changing the drawing code.
- `ross-split-*` is the courtyard photograph in two layers, made by
  `scripts/images/split-ross-sky.py`.
