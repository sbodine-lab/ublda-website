# Roadmap

`/roadmap` shows what UBLDA wants to build. One 3D ramp starts with the founders on the ground and is built as the reader climbs. The last picture on the home page's "Where we’re going" section is the same building.

- Words: `src/features/equator/roadmapGoals.ts`. Page: `Roadmap.tsx` and `roadmap.css`.
- Model: `stories/models/roadmap.ts`. It is one world for the whole page, so `Story` gets `world` and the model gets its place on the climb from 0 to 1.
- Still pictures: `node --experimental-strip-types scripts/story-pictures/make.mjs roadmap` with the site running on port 5199. Remake them after changing the model.

## Rules

- Everything after "Today" is a goal, except consulting. Say "we want". Don't add dates or name partners until they are real.
- When a goal happens, move it into "Today" or say it's running.
- Founders are described as a group. Don't say who has a disability.
- Counts in the model are real. 67 coins of $10 billion, 7 of 24 people, bars of 1 to 2.6 and 30 company towers.
- The CEO count is from January 25, 2024. Rankings differ by method, so keep the date and the source.
- The ramp rises one in twelve, the steepest the ADA allows.
