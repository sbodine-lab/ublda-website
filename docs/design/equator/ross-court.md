# Ross at the top of the home page

The home page opens on the glass corner of the Ross School of Business, seen from
the courtyard. It shows the hour, the weather and the season in Ann Arbor right
now. Scrolling glides to the frosted glass, where people sit and walk as shadows.

Never show the ground. No grass, path or step may be in the picture, at rest or
on the way in, so the building looks taller than it is.

People are only a hint: few, slow, soft and faint (`QUIET` in `glsl/passers.ts` and
`glsl/rooms.ts`). Nobody stands sharp and dark behind the clear glass, where they
look like figurines. The picture has one faint shadow of two people at a table
there. The Join page follows the same rule (`walkers()` in `joinShader.ts`).

It should look like a photograph and match the real building. The court was
modelled in metres from published photographs, floor plans, U.S. Geological
Survey laser points and OpenStreetMap outlines. No Ross or University of Michigan
logo or sign may appear in it.

## How it is drawn

- Blender Cycles rendered the court from three places: the opening view, half way in and
  right at the glass. Each place has one picture for each light on its own: an even
  white sky (`sky`), the sun in the morning, at midday and in the afternoon (`am`,
  `day`, `pm`) and the lamps (`lamps`). `mask` says where the open sky is and how
  much of it the glass mirrors.
- `src/features/equator/courtShader.ts` adds those lights up in the strength and
  color of this hour. On top go the photographed sky, the glass that mirrors it, the
  moon, rain, snow, fog, the people and the light that follows the pointer.
- The pictures lie over the big shapes of the court (`face()`), so the building
  moves as it should when the camera does. The oak is on a sheet of its own.
- `court.css` places the still on upright screens. The drawing reads its place from
  the still, so the two always line up.
- `HeroScene.tsx` shows the still first and fades the drawing in over it. The
  pictures for the way in load last.

There are three sets: `bare`, `snow` (snow on the ground) and `spring` (leaves,
from the end of April to the middle of November). `sky/ground.ts` picks one.

## Make the pictures again

The Blender files are kept with the project's files, not here. Render them as
the notes there say, then:

1. `python scripts/ross-court/pack.py renders public/film/court bare snow spring`
2. `npx vite --port 5199`, then `python scripts/ross-court/stills.py` for the
   stills `public/film/court*` and `ross-join*`. Do this after any change to the shader or the sky too.

3. `python scripts/images/light.py court` (or `join`) for the light copies. Do this
   whenever a picture changes, or slow lines go on showing the old one.

The cameras are written down twice, in the render script and at `PLANE` in
`courtShader.ts`. They must agree.

## Look at one version

Add `?sky=` to the address, for example `?sky=sunset-snow`, `?sky=night-rain` or
`?sky=day-spring`. The words are in `sky/overhead.ts`.

The drawing before this one is still there at `?hero=glass`. To open on it again,
change `OPENING` in `heroScenes.ts`. For a day this picture stood further back and
showed the whole court with its ground. That version is commit ac7aa67.

## Slow lines and weak devices

Everyone gets the live drawing. The still stays only with Data Saver on or in a
browser that can't draw in 3D at all.

- `lighter.ts` picks light copies of the pictures for a slow line, a phone with
  little memory or a screen that can't show more. They have fewer dots and about a
  third of the weight. Shaders ask each picture for its size (`textureSize`), so
  never write a size down in one.
- `parts.ts` draws the picture in bands over several frames for a card that needs
  more than 30 milliseconds for one, and without a graphics card. While the camera
  moves it draws whole pictures with fewer dots. A card rests at least half of the
  time, so phones stay cool and scrolling has it to itself.
- `opener.ts` opens the pictures in a worker, because a large one can hold a slow
  phone up for a quarter of a second. Safari's engine gets empty strips from a
  worker, so there the page opens them. Look at the hero and the footer in Chrome,
  Firefox and Safari's engine after any change there or in `strips.ts`.
- A card that runs out of memory starts over once with the light copies.
- The people behind the glass are one grey picture (`people.avif`). The colored
  one is in `archive/public/film`.
- Pictures that didn't arrive are asked for again (`src/lib/insist.ts`), and the
  ones that did stay on the device (`src/lib/keepFiles.ts`).

## Weather without the live drawing

Everyone sees the weather over Ann Arbor, also while the drawing is on its way or
with Data Saver on.

- `sky/opening.ts` asks for the weather while the page's code still loads. The
  answer is kept for half an hour (`sky/weather.ts`). Without one the hour alone
  sets the light, and the site asks again after three minutes or once the
  connection is back.
- Scenes listed in `WEATHERED` (`sky/ground.ts`) have stills for rain and for a
  grey sky, without any drops or flakes in them.
- `sky/falls.ts` lets rain, snow and fog fall over the still, or over a drawing
  that has stopped or is drawn in bands. It is a small 2D canvas and stops when the
  drawing runs whole.
