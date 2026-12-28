# The footer

The home page starts outside Ross looking in. Every page ends inside, on the
6th floor, close to the tall windows, looking out over Ann Arbor at the hour and
in the weather there now. Nobody is in the room: it is about the windows. A few
tiny pedestrians walk the campus paths far below.
All pages share it. Only the words change. The consulting pages have their own
(see `../consulting/flight.md`) and share the card with the links,
`footerLinks.css`.

## How it is drawn

- `src/features/equator/footer/EndScene.tsx` shows a still and loads the drawing
  when a reader is about a screen away.
- `endScene.ts` loads the pictures, follows the card with the links and draws. A
  device that falls behind gets fewer pixels, then a drawing in bands. See "Slow
  lines and weak devices" in `ross-court.md`.
- `lean.ts` moves the finished picture as the card rises, where the camera can't:
  while the processor draws and over the still. It ends on the same view.
- `strips.ts` cuts the pictures up for the graphics card. In Firefox a strip of an
  upright picture stays empty, so there they are opened upside down and each strip
  turns back. Check the footer in Firefox after any change there.
- `endShader.ts` mixes the pictures with the live sky and draws rain, snow, fog,
  the sun and the moon. Its `pane()` turns a point of the picture into metres on
  the glass, so it has the place of the camera in it.
- `endLight.ts` turns the hero's light into light for a room that looks west. It
  also picks bare trees, May blossoms, full leaves or snow.
- `endView.ts` holds where every picture sits. Its `REST` and the
  `object-position` in `footer.css` must agree, or the still jumps when the
  drawing takes over.
- The sky, the weather and the clouds come from `../sky` and are shared with the
  hero. The clouds are photographs. `sky/photos.ts` says which one each hour and
  weather gets, and `scripts/sky-photos/make.py` makes them.

## The pictures in `public/film/end`

- `room-*` is the window wall of the 6th floor gallery, modelled from published
  photographs and the published plan. The camera stands 1.3 m from the glass and
  0.76 m above the floor, just over the window seat, and looks 52 degrees west of
  north. Daylight, lamps and sun are kept apart, so any hour can be
  mixed from them.
- `ledge-*` is the snow on the sill outside and what stuck to the glass. It loads
  only when there is snow on the ground.
- `city-*` is the town from that window, modelled from U.S. Geological Survey
  laser points and OpenStreetMap outlines. The sun comes from the side, so walls
  have a bright and a dark face. Keep the credit in
  `public/prints/credits.txt`.
- Names with `-upright` are the middle of the same pictures, smaller, for phones.
- `still-*` are pictures of the finished scene. Make them again after any change
  to the scene: run `npx vite --port 5199`, then `python3
  scripts/end-stills/make.py` and again with `snow` and the four hours,
  with `rain grey` and with `snow grey`. The ones with `-snow` are for snow on
  the ground, those with `-rain` and `-grey` for that weather.
- After changing `room-*`, `ledge-*` or `city-*`, run `python scripts/images/light.py
  end` for the light copies.
- `glass*` is the part of the stills that is clear glass, from
  `scripts/end-stills/glass.py`. Rain and snow fall behind it (see "Weather
  without the live drawing" in `ross-court.md`).

What makes it look like a photograph is mostly small: wood grain with satin
varnish, dust and old drops on the glass, light that spills from bright panes over
the dark frames, a little fall-off in the corners and fine grain. A large screen
with a strong processor gets every pixel (`MOST_PIXELS` in `endScene.ts`).

The Blender scenes are kept with the project's files, not here. No Ross or
University of Michigan logo or sign may appear in them.

## Look at one version

Add `?sky=` to any page's address, for example `?sky=sunset`, `?sky=night-snow`
or `?sky=day-rain`. `bare`, `spring`, `leafy` and `autumn` change the trees.
