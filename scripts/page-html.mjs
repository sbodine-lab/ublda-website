// Turns a page drawn by src/prerender.tsx into HTML that can stand on its own
// until the site's code arrives, with just the styles it needs.
import { parseDocument } from 'htmlparser2'
import { compile } from 'css-select'
import postcss from 'postcss'
import { resting, split } from './unused-css/selectors.mjs'

const every = (nodes, visit) => {
  for (const node of nodes) {
    if (node.type === 'tag' || node.type === 'style' || node.type === 'script') visit(node)
    if (node.children) every(node.children, visit)
  }
}
const parse = (html) => parseDocument(html, { withStartIndices: true, withEndIndices: true })

/** Makes the page safe to touch before its code is there. */
export function standAlone(html) {
  return html
    // The browser finds the pictures by itself, in the order they are drawn.
    .replace(/<link rel="preload"[^>]*>/g, '')
    // The words of a story and the people at the coffee table wait for the code to
    // see them scroll in. Until it is here, they are all there.
    .replace(/data-(seen|here)="false"/g, 'data-$1="true"')
    // A form sent now would put the answers in the address. This keeps it from
    // going anywhere, and without names there would be nothing to send.
    .replace(/<form\b/g, '<form method="dialog"')
    .replace(/(<(?:input|textarea|select)\b[^>]*?) name="([^"]*)"/g, (whole, start, name) => (/type="radio"/.test(whole) || html.includes(`type="radio" name="${name}"`) ? whole : start))
}

/** Where the first element with a class starts and ends in the text. */
export function find(html, className) {
  let found
  every(parse(html).children, (node) => {
    if (!found && node.attribs.class?.split(/\s+/).includes(className)) found = node
  })
  return found && { start: found.startIndex, end: found.endIndex + 1 }
}

/** The rules from the stylesheets that this page uses as it stands. It leans
    toward keeping one: states such as :hover count as used, and so does any
    selector that can't be read. The full stylesheets follow with the code. */
export function firstStyles(html, sheets) {
  const elements = []
  every(parse(html).children, (node) => elements.push(node))
  const tests = new Map()
  const used = (selector) => {
    if (!tests.has(selector)) {
      let answer = true
      try {
        const plain = resting(selector)
        const test = /^(\*|html|body|:root|:host)?$/.test(plain) || /\b(html|body|:root|:host)\b/.test(plain) ? null : compile(plain)
        if (test) answer = elements.some((element) => test(element))
      } catch {
        answer = true
      }
      tests.set(selector, answer)
    }
    return tests.get(selector)
  }
  const root = postcss.parse(sheets.join('\n'))
  root.walkRules((rule) => {
    if (/keyframes/.test(rule.parent.name ?? '')) return
    if (rule.parent.type === 'rule') return // Judged with the rule around it.
    const kept = split(rule.selector).filter(used)
    if (kept.length) rule.selector = kept.join(',')
    else rule.remove()
  })
  root.walkAtRules((rule) => {
    if (rule.name === 'media' && /^print$/.test(rule.params)) rule.remove()
  })
  const text = root.toString()
  root.walkAtRules(/keyframes$/, (rule) => {
    if (!new RegExp(`(^|[^-\\w])${rule.params}([^-\\w]|$)`).test(text.replace(rule.toString(), ''))) rule.remove()
  })
  root.walkComments((comment) => comment.remove())
  const empty = () => {
    let removed = false
    root.walkAtRules((rule) => {
      if (rule.nodes && !rule.nodes.length && rule.name !== 'layer') { rule.remove(); removed = true }
    })
    return removed
  }
  while (empty());
  return root.toString().replace(/\n\s*/g, '')
}
