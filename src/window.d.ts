/** The version of the pictures in public/film. See vite.config.ts. */
declare const __FILM__: string

interface Window {
  /** The last button pressed before the site's code arrived. See lib/early.ts. */
  tapped?: HTMLButtonElement
  /** True while files are asked for ahead of time. See quietAhead in vite.config.ts. */
  ahead?: boolean
  /** Set by the scripts that make the stills. They take the full pictures, drawn whole. */
  forStills?: boolean
}
