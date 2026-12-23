// Deletes the rules that find.mjs listed as gone.
//
//   node scripts/unused-css/remove.mjs [report.json] [list] [list]
//
// Name more lists to delete them too, such as "switched off". Read those first.
// Then run compare.mjs to check that no page looks different.
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { split } from './selectors.mjs'

const root = path.resolve(import.meta.dirname, '../..')
const report = JSON.parse(readFileSync(process.argv[2] ?? 'outputs/unused-css/report.json', 'utf8'))
const lists = process.argv.length > 3 ? process.argv.slice(3) : ['gone']
const plain = (selector) => selector.replace(/\s+/g, ' ')

const unused = new Map()
for (const { file, selectors } of lists.flatMap((list) => report[list])) {
  if (!unused.has(file)) unused.set(file, new Set())
  for (const selector of selectors) unused.get(file).add(plain(selector))
}
for (const [file, dead] of unused) {
  const before = readFileSync(path.join(root, file), 'utf8')
  const sheet = postcss.parse(before)
  sheet.walkRules((rule) => {
    if (/keyframes/.test(rule.parent.name ?? '') || rule.parent.type === 'rule') return
    const all = split(rule.selector)
    const left = all.filter((selector) => !dead.has(plain(selector)))
    if (!left.length) rule.remove()
    else if (left.length < all.length) rule.selector = left.join(',\n')
  })
  // Media queries left with nothing inside, from the innermost out.
  const empty = (box) => box.nodes?.forEach((node) => { empty(node); if (node.type === 'atrule' && node.nodes && node.nodes.every((it) => it.type === 'comment')) node.remove() })
  empty(sheet)
  const after = sheet.toString()
  writeFileSync(path.join(root, file), after)
  console.log(`${file}: ${before.length - after.length} characters shorter`)
}
