# Speaker stories

Each `/speakers/<id>` page tells the person's story in parts. A 3D model stands on the page's own color for each part and the camera moves as the reader scrolls.

- Words: `src/features/equator/stories/copy.ts`. `line` is what everyone reads, in 30 words or fewer. `more` waits behind "Read more".
- Models: `stories/models/<id>.ts`. A key in `models` matches a `key` in the words. `backdrop` is the view behind the portrait.
- Pieces for models: `models/kit.ts`. Drawing: `models/engine.ts`. Page behavior: `Story.tsx`, which works for any story.

## Add or change a part

1. Edit the words, then the model.
2. Look at it with `npx vite --port 5199`.
3. Remake the still pictures with `node --experimental-strip-types scripts/story-pictures/make.mjs <id>`. They stand in when motion is off, the window is short or 3D is unavailable.

## Rules

- Every claim needs a source in `speakerProfiles.ts`. Counts in a model are real: 81, 177 and 329 pairs of seats, 40 stores, 900 homes, 214 figures for 214,000 students.
- Attribute company figures. Say Bernstein sued Northwest Airlines, which Delta later bought.
- The stadium case settled. The 2008 agreement's numbers are minimums.
- Models are hidden from screen readers. `picture` describes each one.
- Text on every ground color keeps at least 7:1 contrast.
- Don't play Resilience Revealed on our site. Link to the Ann Arbor District Library.
