// Reads the site's stylesheets and turns each selector into one that a plain
// page can be asked about.
import { readFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'

// These depend on the pointer, the keyboard or what is in a field, so a rule
// that uses one is judged by the element it sits on.
const LIVE = /^:(hover|focus|focus-visible|focus-within|active|visited|link|any-link|target|autofill|-webkit-autofill|user-invalid|user-valid|invalid|valid|placeholder-shown|disabled|enabled|checked|indeterminate|fullscreen|popover-open|modal|open|playing|paused|starting-style|active-view-transition)$/
const DRAWN = /^::|^:(before|after|first-line|first-letter)$/

/** Splits "a, b:is(c, d)" into its top-level parts. */
export function split(list) {
  const parts = []
  let depth = 0
  let part = ''
  for (let i = 0; i < list.length; i++) {
    const c = list[i]
    if (c === '\\') { part += c + list[++i]; continue }
    if (c === '"' || c === "'") {
      const start = i
      for (i++; list[i] !== c; i++) if (list[i] === '\\') i++
      part += list.slice(start, i + 1)
      continue
    }
    if (c === '(' || c === '[') depth++
    if (c === ')' || c === ']') depth--
    if (c === ',' && !depth) { parts.push(part.trim()); part = '' } else part += c
  }
  if (part.trim()) parts.push(part.trim())
  return parts
}

const closing = (text, open) => {
  let depth = 0
  for (let i = open; i < text.length; i++) {
    if (text[i] === '"' || text[i] === "'") { const q = text[i]; for (i++; text[i] !== q; i++) if (text[i] === '\\') i++ }
    else if (text[i] === '(') depth++
    else if (text[i] === ')' && --depth === 0) return i
  }
  throw new Error(`Unbalanced selector: ${text}`)
}

/** The selector without the parts that come and go. It matches at least
    everything the original can, so an unused verdict errs toward "used". */
export function resting(selector) {
  let out = ''
  for (let i = 0; i < selector.length;) {
    const c = selector[i]
    if (c === '\\') { out += c + selector[i + 1]; i += 2; continue }
    if (c === '[') {
      let j = i
      while (selector[j] !== ']') { if (selector[j] === '"' || selector[j] === "'") { const q = selector[j++]; while (selector[j] !== q) j++ } j++ }
      out += selector.slice(i, j + 1)
      i = j + 1
      continue
    }
    if (c !== ':') { out += c; i++; continue }
    const name = /^::?[-\w]+/.exec(selector.slice(i))[0]
    let end = i + name.length
    let inside = null
    if (selector[end] === '(') { const close = closing(selector, end); inside = selector.slice(end + 1, close); end = close + 1 }
    // Nothing to hang on to, as in "> :hover", so any element will do.
    const alone = !out.trimEnd() || /[>+~\s]$/.test(out)
    if (DRAWN.test(name) || LIVE.test(name)) { if (alone) out += '*' }
    else if (inside !== null && /^:(is|where|not|has|matches)$/.test(name)) {
      const parts = split(inside).map((part) => {
        const lead = /^[>+~]\s*/.exec(part)?.[0] ?? ''
        const plain = lead + resting(part.slice(lead.length))
        return { plain, live: plain !== part }
      })
      if (name === ':not') {
        const sure = parts.filter((part) => !part.live).map((part) => part.plain)
        if (sure.length) out += `:not(${sure.join(',')})`
        else if (alone) out += '*'
      } else if (parts.some((part) => part.plain === '' || part.plain === '*')) {
        if (name === ':has') out += `${alone ? '*' : ''}:has(*)`
        else if (alone) out += '*'
      } else out += `${name}(${parts.map((part) => part.plain).join(',')})`
    } else out += name + (inside === null ? '' : `(${inside})`)
    i = end
  }
  return out.trim()
}

/** Every rule in the stylesheets, with the conditions around it. */
export function readRules(files, root) {
  const rules = []
  for (const file of files) {
    postcss.parse(readFileSync(file, 'utf8'), { from: file }).walkRules((rule) => {
      if (/keyframes/.test(rule.parent.name ?? '')) return
      const conditions = []
      let nested = false
      for (let up = rule.parent; up.type !== 'root'; up = up.parent) {
        if (up.type === 'atrule') conditions.unshift(`@${up.name} ${up.params}`)
        else nested = true
      }
      if (nested) return // Judged with the rule around it.
      rules.push({
        file: path.relative(root, file),
        line: rule.source.start.line,
        selectors: split(rule.selector),
        conditions: conditions.join(' '),
        bytes: rule.toString().length,
        declarations: rule.nodes.filter((node) => node.type === 'decl').map((node) => ({ name: node.prop, value: node.value, important: !!node.important })),
      })
    })
  }
  return rules
}

/** Every source file the entry reaches through its imports, joined together. */
export function reachableCode(entry) {
  const seen = new Set()
  const queue = [entry]
  let text = ''
  while (queue.length) {
    const file = queue.pop()
    if (seen.has(file)) continue
    seen.add(file)
    const code = readFileSync(file, 'utf8')
    text += `\n${code}`
    for (const [, from] of code.matchAll(/(?:from|import)\s*\(?\s*["'](\.[^"']+)["']/g)) {
      const found = ['', '.ts', '.tsx', '/index.ts'].map((end) => path.resolve(path.dirname(file), from + end)).find((it) => /\.(ts|tsx|json)$/.test(it) && existsSync(it))
      if (found) queue.push(found)
    }
  }
  return text
}

/** Says whether the code can put a class on something, alone or by joining
    pieces, as in `at-${hour}`. */
export function classNamer(code) {
  const words = new Set(code.match(/[A-Za-z][\w-]*/g))
  const starts = [...new Set([...code.matchAll(/([A-Za-z][\w-]*-)(?:\$\{|["'`]\s*\+)/g)].map((m) => m[1]))]
  return (name) => words.has(name) || starts.some((start) => name.startsWith(start))
}

/** The classes an element must have for the selector to match. One of several
    choices in :is(), or anything in :not(), doesn't count. */
export function classesIn(selector) {
  let text = selector.replace(/\[[^\]]*\]/g, '')
  for (let at; (at = /:(is|where|not|has|matches)\(/.exec(text));) {
    const open = at.index + at[0].length - 1
    const close = closing(text, open)
    const inside = split(text.slice(open + 1, close))
    text = text.slice(0, at.index) + (at[1] !== 'not' && inside.length === 1 ? ` ${inside[0]}` : '') + text.slice(close + 1)
  }
  return [...text.matchAll(/\.(-?[A-Za-z_][\w-]*)/g)].map((m) => m[1])
}

/** Declarations that a later rule with the same selector always replaces. */
export function replaced(rules) {
  const last = new Map()
  const out = []
  for (const rule of [...rules].reverse()) {
    for (const { name, value, important } of rule.declarations) {
      const winners = rule.selectors.map((selector) => {
        const later = last.get(`${selector}|${name}`) ?? []
        return later.find((it) => (!it.conditions || it.conditions === rule.conditions) && (it.important || !important))
      })
      if (winners.every(Boolean)) out.push({ file: rule.file, line: rule.line, selector: rule.selectors.join(', '), name, value, by: `${winners[0].file}:${winners[0].line}`, bytes: name.length + value.length + 3 })
      for (const selector of rule.selectors) {
        const key = `${selector}|${name}`
        last.set(key, [...(last.get(key) ?? []), { ...rule, important }])
      }
    }
  }
  return out.reverse()
}
