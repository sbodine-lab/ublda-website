# The flight on the consulting pages

The consulting pages are one camera move. It climbs from the Ross courtyard
through a cloud and comes out above the others. Mist then rises over the sky and
becomes the page's paper. At the end the camera falls out of that same mist and
the clouds below drift apart over Ross.

- `src/pages/consulting/flight/Flight.tsx` keeps one canvas behind the page and
  turns the scroll position into a place on the path. The same number plays the
  opening's words through `follow.ts`.
- `path.ts` holds the camera, the mist and the paper for every place on the page,
  and where the gap over Ross and the cloud under the words are. Its curves have
  no jumps in speed or push, so add points to them rather than a second move.
- `shaders.ts` and `renderer.ts` work out a field of clouds once on the graphics
  card, then follow sight lines through it for each frame.
- The mist (`mist` in a `Shot`) is thin cloud with no shape of its own, above or
  below a ragged level. It is the white inside the cloud, the haze between the
  tops, the page's rising edge and the cloud the camera falls out of.
- Clouds are drawn smaller than the screen, and each frame looks at slightly
  different spots. `SETTLE` moves what was drawn before to where the camera now
  sees it and refines it, so the clouds are finer than any one frame and do not
  flicker. Cards that cannot keep fine shades skip this.
- Hidden frames are timed at the start to decide how much smaller. The first one
  is not counted, because a card that has never drawn the clouds spends it
  getting ready. A device that still falls behind gets fewer pixels, then
  pictures.
- The ground picture is mirrored past its edges, so haze closes in there. Without
  it a second Ross shows through the gaps.
- At the top of the page the drawing has to match the photograph and its CSS
  exactly. Change the blue behind the title in `.ross-calm` and `BEHIND` together.
- Test on real hardware. Software drawing hides seams and pauses that show on a
  real graphics card.
- Pausing motion, turning the screen and losing the graphics card each start
  over on a new canvas, so the old one gives back its memory.
- A canvas that changes size is empty. Draw it again in the same step.
- Nothing is drawn while the page's own colour covers the sky.

The Arc University question is `src/pages/consulting/arc/`. The chairs are laid
out by `studio-src/arc-seats/seats.mjs`, with at least one in every state. Every
chair faces Denver, and some places are left open and marked for wheelchairs.

## Pictures

- `ross-ground*` is Ross and its block from straight above. The steps are at the
  top of `studio-src/ross-above/render.py`. Keep the OpenStreetMap credit in
  `public/consulting/photos.txt`.
- `ross-above*`, `title-sky*` and `arc-seats*` are stills of the same scenes, for
  paused motion, Save-Data and devices without a graphics card. Phones, upright
  tablets and wide screens each have their own `ross-above*`. Make them again
  with `studio-src/consulting-stills.mjs` after changing the drawing code.
- `ross-split-*` is the courtyard photograph in two layers, made by
  `scripts/images/split-ross-sky.py`.
