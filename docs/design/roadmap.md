# Roadmap

`/roadmap` shows what UBLDA wants to build. A paper model of the Ross building goes up one floor at a time as the reader scrolls. Each floor is a goal, dashed lines show what isn't built and the UBLDA mark lands on the roof last. The home page's "Where we’re going" section shows the same building.

- Words: `src/features/equator/roadmapGoals.ts`. Page and opening text: `Roadmap.tsx` and `roadmap.css`.
- Model: `stories/models/roadmap.ts`. `world` follows the scroll on `/roadmap`, so `Story` gets `world` and the model gets its place from 0 to 1. `home` is seen from one spot.
- Home page: `Growing` in `HomeCommunity.tsx`. The building goes up over 24 seconds while it is on screen, whatever the scroll speed. Change `BUILD` for another pace. It is the calm version: no crane or confetti, and pieces come from close by.
- Still pictures: `node --experimental-strip-types scripts/story-pictures/make.mjs roadmap` with the site running on port 5199. Remake them after changing the model.

## Rules

- Everything after "Today" is a goal, except consulting. Say "we want". Don't add dates or name partners until they are real.
- When a goal happens, move it into "Today" or say it's running.
- Founders are described as a group. Don't say who has a disability.
- Careers are open to any field (Sam, December 23, 2026). The fields shown are examples, the last button is always the open one and its place on the third floor stays a dashed outline. Don't cut it back to a short list. To add a field, add an option in `roadmapGoals.ts` and its place in `STANDS` and `work` in the model, in the same order.
- Counts in the model are real. 67 shopping bags of $10 billion, 7 of 24 people, bars of 1 to 2.6 and 30 company towers with a person on each.
- The CEO count is from January 25, 2024. Rankings differ by method, so keep the date and the source.
- The building follows the terracotta, frosted glass and oak of the real one. Don't add a Ross or U-M logo or sign.
- The elevator reaches every floor. Don't add a floor it can't reach.
- On `/roadmap` a crane lifts each new floor into place. The last floor ends in a golden evening.
- People come from `crowdShapes` in the kit and share one drawing for each shape, so a full building takes about 70 drawings. Keep it under 100, and the file at about 20 KB compressed.
