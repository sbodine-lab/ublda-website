import { Component, type ReactNode } from 'react'

/** Shown in place of a blank page when something fails to load or draw. A page
    left open through an update can ask for files that are gone, so it reloads
    itself once first. */
export class PageError extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    const visit = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
    const missingFile = /import|module|preload/i.test(String(error))
    if (missingFile && navigator.onLine && visit && visit.type !== 'reload') window.location.reload()
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main id="main-content" style={{ maxWidth: '38em', margin: '4em auto', padding: '0 1em', font: '1.125rem/1.6 sans-serif' }}>
        <h1 style={{ fontSize: '2rem', marginBottom: '0.5em' }}>This page didn’t load</h1>
        <p>
          <a href={window.location.href} onClick={(event) => { event.preventDefault(); window.location.reload() }}>Reload the page</a>. If it
          still doesn’t work, email <a href="mailto:snaber@umich.edu">snaber@umich.edu</a>.
        </p>
      </main>
    )
  }
}
