# The footer

The home page starts outside Ross looking in. Every page ends inside, on the
6th floor, close to the tall windows, looking out over Ann Arbor at the hour and
in the weather there now. Nobody is in the picture: it is about the windows.
All pages share it. Only the words change. The consulting pages have their own
(see `../consulting/flight.md`) and share the card with the links,
`footerLinks.css`.

## How it is drawn

- `src/features/equator/footer/EndScene.tsx` shows a still and loads the drawing
  when a reader is about a screen away.
- `endScene.ts` loads the pictures, follows the card with the links and draws. A
  device that falls behind gets fewer pixels, then the still.
- `endShader.ts` mixes the pictures with the live sky and draws rain, snow, fog,
  the sun and the moon. Its `pane()` turns a point of the picture into metres on
  the glass, so it has the place of the camera in it.
- `endLight.ts` turns the hero's light into light for a room that looks west. It
  also picks bare trees, leaves or snow.
- `endView.ts` holds where every picture sits. Its `REST` and the
  `object-position` in `footer.css` must agree, or the still jumps when the
  drawing takes over.
- The sky, the weather and the clouds come from `../sky` and are shared with the
  hero.

## The pictures in `public/film/end`

- `room-*` is the window wall of the 6th floor gallery, modelled from published
  photographs and the published plan. The camera stands 1.3 m from the glass and
  0.76 m above the floor, just over the window seat, and looks 52 degrees west of
  north. Daylight, lamps and sun are kept apart, so any hour can be
  mixed from them. `room-upright-*` is the part that phones load.
- `city-*` is the town from that window, modelled from U.S. Geological Survey
  laser points and OpenStreetMap outlines. Keep the credit in
  `public/prints/credits.txt`.
- `still-*` are pictures of the finished scene. Make them again after any change
  to the scene: run `npx vite --port 5199`, then `python3
  scripts/end-stills/make.py` and again with `snow` and the four hours.
  The ones with `-snow` are for `?sky=day-winter` (`../sky/winterBreak.ts`).

The Blender scenes are kept with the project's files, not here. No Ross or
University of Michigan logo or sign may appear in them.

## Look at one version

Add `?sky=` to any page's address, for example `?sky=sunset`, `?sky=night-snow`
or `?sky=day-rain`. `leafy` and `autumn` change the trees.
