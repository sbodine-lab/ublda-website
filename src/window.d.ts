interface Window {
  /** The last button pressed before the site's code arrived. See lib/early.ts. */
  tapped?: HTMLButtonElement
  /** True while files are asked for ahead of time. See quietAhead in vite.config.ts. */
  ahead?: boolean
}
