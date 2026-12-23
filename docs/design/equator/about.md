# The About page

The story goes past in panes of light glass, like those on Join, over a real
photograph of Ross. The photograph is a close view of the glass at the entrance,
in black and white toned with the site's navy. As the page scrolls it slides
slowly along the glass, from the corner of the building to the doors.

## The photograph

- By Dennis Sparks, CC BY-SA 2.0. The credit in `public/prints/credits.txt` has to
  stay, and our cropped version is shared under the same license.
- `python3 scripts/about-photo.py <the original>` makes `public/film/ross-glass-*`.
  The original is kept with the project's files, not here. The crop stays above a
  Block M sign, two paper notices and the people inside, so don't make it taller.
- `about.css` places the strip with the corner of the building in the middle on
  phones, or against its right edge on wide windows. `scenes/about.ts` slides it.
  With motion paused it stays still.
- It doesn't follow the hour or the weather.

Photos of real people stay on panes and never look as if they were taken at the
building.

## The earlier versions

- The Winter Garden, drawn live at the real hour and weather, is still the scene
  `garden` in `heroScenes.ts`. To bring it back, put
  `<HeroScene scene="garden" whole />` in `.ab-view`, add `ab-view` to the parts
  in `scripts/prepare-github-pages.mjs` and restore the rules for `.club-film` in
  `about.css` from commit 767f030. `scripts/garden-stills.py` makes its stills again,
  plain and with `snow`.
- The terracotta wall is in `archive/src/features/equator`.
