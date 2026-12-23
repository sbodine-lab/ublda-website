# The About page

The home page looks into Ross from outside and the footer looks out from the 6th
floor. About stands in the Winter Garden between them and looks up through its
glass roof, at the hour and in the weather there now. As the page scrolls the
camera walks south through the hall, and the story goes past in panes of light
glass like those on Join. There are no people in the room.

## How it is drawn

- `src/features/equator/HeroScene.tsx` shows a still, then draws the scene named
  `garden` in `heroScenes.ts` over it. With motion paused it draws one picture.
- `src/features/equator/gardenShader.ts` mixes the pictures with the live sky. It
  lays them back onto the floor, walls and roof of the hall, so the camera can
  move. The columns, the glass fins and the curved blades are a layer of their
  own, each at its own distance.
- `about.css` places the still with the same part in view as the shader. Change
  both together, or the picture jumps when the drawing takes over.
- `scenes/about.ts` moves the photos a little against the panes.

## The pictures in `public/film`

- `garden-shell-*` is the room and `garden-tall-*` is what stands in it. `day` is
  the light of the sky, `lamps` the light of the lamps. `masks` holds three gray
  pictures side by side: what the layer covers, the noon sun and the evening sun.
  Phones load the `-portrait` ones, the middle part of the same pictures.
- `garden.*`, `garden-day.*`, `garden-sunrise.*` and `garden-sunset.*` are stills of
  the finished scene. Make them again after any change to it with
  `python3 scripts/garden-stills.py` and again with `snow`, for
  winter break (`sky/winterBreak.ts`).

The room is modelled in Blender from published photographs of the building. The
scene is kept with the project's files, not here. No Ross or University of
Michigan logo or sign may appear in it. Photos of real people stay on panes and
never look as if they were taken in the room.

## Look at one version

Add `?sky=` to the address, for example `/about?sky=sunset`,
`/about?sky=night-snow` or `/about?sky=day-rain`.

The version before this one is in `archive/src/features/equator`.
