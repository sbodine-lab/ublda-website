# The footer

The home page starts outside Ross looking in. Every page ends inside, on the
6th floor, looking out over Ann Arbor at the hour and in the weather there now.
All pages share it. Only the words change. The consulting pages have their own
(see `../consulting/flight.md`) and share the card with the links,
`footerLinks.css`.

## How it is drawn

- `src/features/equator/footer/EndScene.tsx` shows a still and loads the drawing
  when a reader is about a screen away.
- `endScene.ts` loads the pictures and the film, follows the card with the links
  and draws. A device that falls behind gets fewer pixels, then the still.
- `endShader.ts` mixes the pictures with the live sky and draws rain, snow, fog,
  the sun and the moon.
- `endLight.ts` turns the hero's light into light for a room that looks west. It
  also picks bare trees, leaves or snow.
- `endView.ts` holds where every picture sits. Its `REST` and the
  `object-position` in `footer.css` must agree, or the still jumps when the
  drawing takes over.
- The sky, the weather and the clouds come from `../sky` and are shared with the
  hero.

## The pictures in `public/film/end`

- `room-*` is the 6th floor gallery, modelled from published photographs and the
  published plan. Daylight, lamps and sun are kept apart, so any hour can be
  mixed from them. `room-upright-*` is the part that phones load.
- `people.mp4` is the people by the window. It replaces their part of the room.
- `city-*` is the town from that window, modelled from U.S. Geological Survey
  laser points and OpenStreetMap outlines. Keep the credit in
  `public/prints/credits.txt`.
- `still-*` are pictures of the finished scene. Make them again after any change
  to the scene: run `npx vite --port 5199`, then `python3
  scripts/end-stills/make.py`.

The Blender scenes are kept with the project's files, not here. No Ross or
University of Michigan logo or sign may appear in them.

## Look at one version

Add `?sky=` to any page's address, for example `?sky=sunset`, `?sky=night-snow`
or `?sky=day-rain`. `leafy` and `autumn` change the trees.
