/** Sets up something a page can do without, such as drawing over a still picture.
    If that fails, what is already there stays. The fault goes to the console, where
    scripts/check-pages.mjs finds it. */
export function attempt<T>(setUp: () => T): T | undefined {
  try {
    return setUp()
  } catch (error) {
    console.error(error)
  }
}
