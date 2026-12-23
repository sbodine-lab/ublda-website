# Speaker stories

Each `/speakers/<id>` page tells the person's story in parts. A 3D model stands on the page's own color for each part and the camera moves as the reader scrolls.

- Words: `src/features/equator/stories/copy.ts`. `line` opens each part in larger type, in 30 words or fewer. `more` is the rest and everyone sees it.
- Models: `stories/models/<id>.ts`. A key in `models` matches a `key` in the words. `backdrop` is the view behind the portrait.
- Pieces for models: import them all from `models/kit.ts`. Shapes and paint are in `base.ts`, figures in `people.ts`, and trees, lamps, furniture, light and air in `props.ts`.
- Drawing: `models/engine.ts`. Page behavior: `Story.tsx`, which works for any story.

## Add or change a part

1. Edit the words, then the model.
2. Look at it with `npx vite --port 5199`.
3. Remake the still pictures with `node --experimental-strip-types scripts/story-pictures/make.mjs <id>`. They stand in when motion is off, the window is short or 3D is unavailable, and on a slow connection until the 3D arrives.

## Making a model

- **Building.** A model is a function that returns its `root`, `views` and `update`. Write it as `function* name(): Making` and put a `yield` after each heavy piece, or build a list with `yield* each(list, make)`. The page then gets a moment in between and nothing stalls. Keep each step under 15 ms on a laptop. `measure.mjs` prints the longest one. `whole(steps)` builds a model in one go for a script. Take rounded lumps from `gem(radius, detail)`, which reuses its shape.
- **People.** `person` stands, `sitter` sits, `rider` uses a wheelchair. Give each a `pose` and a `seed`. They face the viewer, except riders, who face right. `walker` and `roller` move: call `pose`, `walk` or `roll` in `update`, and put things in their `hands`. Big crowds use `crowdShapes` with `many`.
- **Cost.** `fuse(group)` turns everything that stands still into one drawing. Hold on to pieces that move and mark them `userData.apart`. Aim for under 100 drawings and 100,000 triangles for a model, and never more than 150 and 200,000. `node scripts/story-pictures/measure.mjs <id>` counts them.
- **Arriving.** Each child of `root` folds up by itself, from left to right. `enter(piece, how, wait)` changes how and when.
- **Light.** `update` gets `light`, which is daylight again on every frame. Dim `sun` and `sky` for dusk or a dark hall, move the sun with `from`, or stand the one `lamp` somewhere. `glows` and `beam` cost one drawing each.
- **Shadows.** Return false from `update` on frames when nothing that casts a shadow moved.
- **Size.** A speaker's models are 10 to 20 KB compressed and load only on that speaker's page, next to 140 KB of three.js. A long story can take more than 10.
- **New kinds of surface** need a line in `specks()` in `engine.ts`, or the page stops to compile them in the middle of a scroll.
- **Glitches.** `node scripts/story-pictures/film.mjs <id> <folder> <key:progress:option> <key:progress:option>` films the way from one view to the next.

## Rules

- Every claim needs a source in `speakerProfiles.ts`. Counts in a model are real: 81, 177 and 329 pairs of seats, 40 stores, 900 homes, 214 figures for 214,000 students.
- No small-type notes, caveats or instructions such as “pick one to see more”. Word the claim so it is true and put the source in the sentence: “By Arc’s count”.
- Attribute company figures. Say Bernstein sued Northwest Airlines, which Delta later bought.
- The stadium case settled. The 2008 agreement's numbers are minimums.
- Never lay two colors in the same place. They flicker in 3D, so cut shapes to fit side by side as `models/mark.ts` does.
- Models are hidden from screen readers. `picture` describes each one.
- Text on every ground color keeps at least 7:1 contrast.
- Don't play Resilience Revealed on our site. Link to the Ann Arbor District Library.

## Shelf of work

`WorkShelf.tsx` stands a speaker's books, films, papers and podcasts on a shelf in 3D below the story. Give a piece in `speakerProfiles.ts` a `show` to put it there. Without one it goes in the plain list.

- Covers and stills are in `public/work` and come from the publisher or maker. Keep Ross and U-M logos out of the crop.
- `form: "paper"` needs no picture. It sets the title, source and author itself.
- The stills from Resilience Revealed are CC BY-NC-SA, so keep the credit in Sources.

## Classes

`classes` in `speakerProfiles.ts` lists what a speaker teaches, and `ClassList.tsx` draws a picture for each. Check them each term against the Ross course page, which names the instructor and the terms.

## Nestidd

`Nestidd.tsx` is on Andrew Parker's page. The space inside the logo's "n" is a doorway, and scrolling goes through it to a photo of the founders. The photos come from Nestidd by way of its site, Michigan Ross, Property Chronicle and Voyage Chicago. House numbers are painted out because people live there, so do the same for any new photo.

## Event recaps

`/events/december-panel`, `/events/arc-thrift` and `/events/nestidd` use the same stage. Words are in `src/features/equator/recaps.ts` and models in `stories/models/<event>.ts`. The three models share the kit in `stories/models/kit.ts`. `models/stadium.ts` is the stadium under its airliner, simpler than the one on Justice Bernstein’s page. `models/table.ts` holds the December panel's round table and its paper cutter, `press()`, which cuts a whole scene into one mesh so it draws fast. The still-picture script takes the event's name too.

- Nobody recorded the talks. Say what was discussed, never what someone answered, and don't give attendance.
- The December panel ends in `PanelCollage.tsx`, a cut paper collage of its speakers. `scripts/panel-collage.py` draws the paper from the outlines of their headshots. Run it again after changing a headshot, a place or a color.
- The Sign language class shows the ASL sign for “I love you”. Index finger, little finger and thumb are out and the middle two are down.
- Never weigh, price or rank a person in a scene. The last panel topic weighs coins against an equals sign.
- Each scene stays under 100 drawings and 280,000 triangles a frame, and the people on /events/arc-thrift are exactly 10, 300 and 600.
- Put a new event in `recaps`, `EventRecap.tsx`, `EventSections.tsx`, `routeMeta.ts` and `scripts/prepare-github-pages.mjs`.

## Opening of /events

`EventSwirl.tsx` spins every past event out around the club's mark. Each event is an island in `stories/models/events.ts` and a row in `pastEvents.ts`, in the same order. Once an upcoming event has passed, add both, run the still-picture script with `events` and `tests/event-swirl.test.ts` will pass again.

- It takes up one screen and doesn't hold the page while someone scrolls.
- Dragging or swiping sideways spins the islands. A finger moving up or down still scrolls.
- The buttons do everything a click on an island does. Pause and reduced motion show still pictures.
