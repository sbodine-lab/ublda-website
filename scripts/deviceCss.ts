import type { Container, Document, Plugin } from 'postcss'

/* Two gaps between devices, closed for every stylesheet when the site is built. */

/* Chrome and Samsung Internet from before late 2022 don't know svh, dvh or lvh.
   They drop the whole declaration, so a pinned scene loses its height and the
   home page falls apart. This writes the same size in vh ahead of each one. */
const UNIT = /(\d)[sdl]v(h|w|min|max)\b/g
const plain = (value: string) => value.replace(UNIT, '$1v$2')

export const viewportUnits: Plugin = {
  postcssPlugin: 'viewport-units',
  Once(root, { AtRule }) {
    root.walkDecls((decl) => {
      const { parent, value } = decl
      if (plain(value) === value || parent?.type !== 'rule') return
      if (!decl.prop.startsWith('--') && !value.includes('var(')) {
        decl.cloneBefore({ value: plain(value) })
        return
      }
      // A browser keeps a unit it doesn't know in a custom property, and in any
      // value with var() in it, and only fails when the value is used. Those are
      // given to the browsers that know the unit.
      const known = new AtRule({ name: 'supports', params: '(height: 1svh)', source: decl.source })
      known.append(parent.clone({ nodes: [decl.clone()] }))
      parent.after(known)
      decl.value = plain(value)
    })
  },
}

/* On a touch screen :hover stays on after a tap, so an arrow someone pressed
   still looks pressed. Hover styles wait for a pointer that can hover. */
const hovers = (selector: string) => /:hover/.test(selector.replace(/:(not|is|has)\([^()]*\)/g, ''))

const asksForHover = (node: Container | Document | undefined): boolean =>
  !!node && ((node.type === 'atrule' && /hover|pointer/.test((node as Container & { params: string }).params)) || asksForHover(node.parent))

export const hoverWithPointer: Plugin = {
  postcssPlugin: 'hover-with-pointer',
  Once(root, { AtRule }) {
    root.walkRules(/:hover/, (rule) => {
      if (asksForHover(rule.parent as Container)) return
      const hover = rule.selectors.filter(hovers)
      const rest = rule.selectors.filter((selector) => !hovers(selector))
      if (!hover.length) return
      const media = new AtRule({ name: 'media', params: '(hover: hover)', source: rule.source })
      media.append(rule.clone({ selectors: hover }))
      rule.after(media)
      if (rest.length) rule.selectors = rest
      else rule.remove()
    })
  },
}
