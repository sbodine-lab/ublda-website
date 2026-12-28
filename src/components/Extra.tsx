import { Component, type ReactNode } from 'react'

/** Around what a page can do without, such as a moving picture. If it fails, only
    it goes. The page around it stays, and so do its forms and links. */
export class Extra extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}
