# Clouds on the consulting pages

The opening climbs from the Ross courtyard into the clouds and comes out above
them. Every consulting page ends by looking back down through them at Ross.
Page titles stand in the same sky.

- `src/pages/consulting/clouds/` draws both scenes on one canvas each.
  `layout.ts` places the clouds, `renderer.ts` draws them and `Clouds.tsx`
  decides when. The opening's scroll position comes from `scrollScenes.ts`
  through `climb.ts`.
- The drawing code and pictures load after the first view. Without a graphics
  card or on Save-Data the pictures underneath stay. When motion is paused the
  opening is the photograph and the footer is one still drawing.
- Slow devices get fewer pixels, then none.

## Making the pictures again

1. `python studio-src/clouds/render.py tower out/tower.png 900 32 440` for each
   name in the file. It needs `bpy` and `numba` and takes one to three minutes
   a cloud.
2. `python studio-src/clouds/atlas.py out public/consulting` packs them. The
   cells match `SHAPES` in `layout.ts`.
3. `python studio-src/clouds/title.py out public/consulting` makes the sky
   behind the titles.
4. `scripts/images/split-ross-sky.py` makes the courtyard's two layers and
   `scripts/images/ross-above.py` the view from above, which is an AI-generated
   picture (see hero-photo-source.md) and is credited as one in
   `public/consulting/photos.txt`.
