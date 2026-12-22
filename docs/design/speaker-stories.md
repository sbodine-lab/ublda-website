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

## Event recaps

`/events/december-panel`, `/events/arc-thrift` and `/events/nestidd` use the same stage. Words are in `src/features/equator/recaps.ts` and models in `stories/models/<event>.ts`. `models/table.ts` is the round table that two of them share. The still-picture script takes the event's name too.

- Nobody recorded the talks. Say what was discussed, never what someone answered, and don't give attendance.
- Put a new event in `recaps`, `EventRecap.tsx`, `EventSections.tsx`, `routeMeta.ts` and `scripts/prepare-github-pages.mjs`.

## Opening of /events

`EventSwirl.tsx` spins every past event out around the club's mark. Each event is an island in `stories/models/events.ts` and a row in `pastEvents.ts`, in the same order. Once an upcoming event has passed, add both, run the still-picture script with `events` and `tests/event-swirl.test.ts` will pass again.

- It takes up one screen and doesn't hold the page while someone scrolls.
- The buttons do everything a click on an island does. Pause and reduced motion show still pictures.
