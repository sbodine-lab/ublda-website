import { Component, type ReactNode } from 'react'
import { missingFile, reloadIfOutdated } from '../lib/outdated'

/** Shown in place of a blank page when something fails to load or draw. A page
    left open through an update can ask for files that are gone, and a connection
    can drop, so it reloads itself once the files can be had. With `inside` it stands within the site's own frame, so the
    menu still works. */
export class PageError extends Component<{ children: ReactNode; inside?: boolean }, { failed: boolean }> {
  state = { failed: false }
  gone = false

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    // Without the site around it nothing answers Back and Forward.
    if (!this.props.inside) addEventListener('popstate', () => window.location.reload())
    void this.comeBack(error)
  }

  componentDidMount() {
    this.gone = false
  }

  componentWillUnmount() {
    this.gone = true
  }

  /** Asks again until the page can be had, and at once when the line returns. */
  async comeBack(error: unknown) {
    for (let wait = 2000; missingFile(error) && !this.gone; wait = Math.min(wait * 2, 30_000)) {
      if (await reloadIfOutdated(error, true)) return
      await new Promise<unknown>((again) => {
        addEventListener('online', again, { once: true })
        setTimeout(() => {
          removeEventListener('online', again)
          again(undefined)
        }, wait)
      })
    }
  }

  render() {
    if (!this.state.failed) return this.props.children
    const link = { textDecoration: 'underline', textUnderlineOffset: '0.25em' }
    const words = (
      <>
        <a style={link} href={window.location.href} onClick={(event) => { event.preventDefault(); window.location.reload() }}>Reload the page</a>. If it
        still doesn’t work, email <a style={link} href="mailto:snaber@umich.edu">snaber@umich.edu</a>.
      </>
    )
    if (this.props.inside)
      return (
        <div className="report">
          <div className="edition-title">
            <h1>This page didn’t load</h1>
            <p>{words}</p>
          </div>
        </div>
      )
    return (
      <main id="main-content" style={{ maxWidth: '38em', margin: '4em auto', padding: '0 1em', font: '1.125rem/1.6 sans-serif' }}>
        <h1 style={{ fontSize: '2rem', marginBottom: '0.5em' }}>This page didn’t load</h1>
        <p>{words}</p>
      </main>
    )
  }
}
