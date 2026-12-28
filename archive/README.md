# Files from earlier versions of the site

The site doesn't use anything in this folder. Nobody checks that it still builds, and links inside it may be broken. It is kept for reference.

Each file has the path it used to have. To bring one back, move `archive/src/pages/Home.tsx` to `src/pages/Home.tsx` and fix its imports.

| Folder | What it holds |
| --- | --- |
| `src/pages`, `src/components`, `src/hooks` | The pages, menu and footer from before the current design. |
| `src/pages/consulting` | The earlier consulting pages and their drawings of Ross. |
| `src/features/equator` | Moving particles and ribbons that no page shows anymore, and the first design's style sheets before unused rules were taken out. |
| `src/features/equator/ClassList.tsx` | The classes Scott Page teaches, with a cut paper picture for each. |
| `src/features/equator/catalogMotion.ts` | The script that moved /opportunities with the scroll before `opportunityCatalog.css` did it. |
| `src/features/equator/stories` | A button that ran Page's team experiment on a new puzzle, and the older `models/table.ts` with a round table and speech bubbles. |
| `src/features/equator/stories/models/props.ts` | Coins, birds, a flag, confetti, puffs of smoke and a table that no 3D scene uses. |
| `public/stories` | The scenes that stood behind each speaker's headshot and an older picture of the December panel. |
| `tests/team-model.test.ts` | The test for Page's team experiment. |
| `src/features/equator/About.tsx`, `about.css`, `scenes/about.ts` | The About page over the terracotta wall, with one pane of glass that the story slid through. |
| `src/lib` | Dates for the fall 2026 applications. |
| `api`, `server` | An email route from when the site ran on Vercel. GitHub Pages can't run it. |
| `scripts` | Checks written for the earlier designs. |
| `public/film` | The three people who talked by the window in the first version of the footer, `people.avif` with the people behind the glass in color, and `clouds-*.avif`, the clouds that were drawn before the sky over Ross was photographed. |
| `src/features/equator/glsl/sky.ts`, `sky/plates.ts` | The shader and the loader for those drawn clouds. See below. |
| `tests` | Tests for the files above. |

## Going back to the drawn sky

The quickest way is `git revert` on the commit called "Photograph the sky over Ross". By hand:

1. Move `public/film/clouds-*.avif` from here to `public/film`.
2. Put `glsl/sky.ts` and `sky/plates.ts` from here in place of the ones in `src/features/equator`.
3. In `HeroScene.tsx` and `footer/endScene.ts`, leave the hour out of the calls to `clouds.open`, `clouds.turn` and `clouds.settled`, set `uForming` to 1 at the start and to `change.forming` after that.
4. Take the `SKY_AHEAD` and `SKY_HAND` lines out of `glassShader.ts` and `joinShader.ts`, and the two tests about photographs out of `tests/sky.test.ts`.
5. The colors in `sky/light.ts` were matched to the photographs. The older ones are in its history.
