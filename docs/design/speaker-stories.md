# Speaker stories

Each `/speakers/<id>` page tells the person's story in parts, with a drawing for each part.

- Words, dates and picture descriptions: `src/features/equator/stories/copy.ts`
- Drawings: `stories/<id>.tsx`. A key in `scenes` matches a `key` in the copy. `Backdrop` sits behind the portrait. Everything is drawn in code, in the colors of the mark.
- Shared shapes: `stories/kit.tsx`. Behaviour: `stories/SpeakerStory.tsx`.

## Rules

- Every claim needs a source in `speakerProfiles.ts`. Counts in a drawing are real: 81, 177 and 329 pairs of seats, 40 stores, 900 homes, 214 dots for 214,000 students.
- Attribute company figures. Say Bernstein sued Northwest Airlines, which Delta later bought.
- The stadium case settled. The 2008 agreement's numbers are minimums.
- With motion off, or in a short window, each drawing sits beside its own words. Keep that working.
- Drawings are hidden from screen readers. `picture` describes each one.
