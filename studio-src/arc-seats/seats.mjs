/* Lays out the chairs of the Arc University question, one class in Colorado and
   an audience in the shape of the country, with a chair in every state.
   In an empty folder: npm i us-atlas@3 topojson-client@3, then from there
   node <repo>/studio-src/arc-seats/seats.mjs
   The outlines are from us-atlas, made from U.S. Census Bureau shapes. */
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const here = createRequire(join(process.cwd(), 'x.js'))
const { feature } = here('topojson-client')
const atlas = JSON.parse(readFileSync(here.resolve('us-atlas/states-albers-10m.json'), 'utf8'))
const COLORADO = '08'
const within = (rings, x, y) => {
  let inside = false
  for (const ring of rings)
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [ax, ay] = ring[i]
      const [bx, by] = ring[j]
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside
    }
  return inside
}
const states = feature(atlas, atlas.objects.states).features
  .filter(({ id }) => Number(id) < 60)
  .map(({ id, geometry }) => ({ id, parts: geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates }))

/** Staggered rows. Each row is its runs of chairs: first column, length and, for
    the class in Colorado, an exclamation mark. */
function lay(gap) {
  const deep = (gap * Math.sqrt(3)) / 2
  const at = (row, column) => [6 + (row % 2) * (gap / 2) + column * gap, 6 + row * deep]
  const rows = Math.floor(600 / deep)
  const columns = Math.floor(964 / gap)
  const grid = Array.from({ length: rows }, (_, row) =>
    Array.from({ length: columns }, (_, column) => {
      const [x, y] = at(row, column)
      return states.find(({ parts }) => parts.some((rings) => within(rings, x, y)))?.id
    }),
  )
  // Small states whose land no chair happened to hit get the nearest free place.
  for (const { id, parts } of states) {
    if (grid.some((row) => row.includes(id))) continue
    const ring = parts.map(([outer]) => outer).sort((a, b) => b.length - a.length)[0]
    const mid = [0, 1].map((k) => (Math.min(...ring.map((p) => p[k])) + Math.max(...ring.map((p) => p[k]))) / 2)
    const spots = grid.flatMap((row, r) => row.map((_, c) => [Math.hypot(at(r, c)[0] - mid[0], at(r, c)[1] - mid[1]), r, c]))
    const [, r, c] = spots.sort((a, b) => a[0] - b[0]).find(([, r, c]) => {
      const there = grid[r][c]
      return !there || grid.flat().filter((s) => s === there).length > 1
    })
    grid[r][c] = id
  }
  let count = 0
  const text = grid.map((row) => {
    const runs = []
    row.forEach((id, c) => {
      if (!id) return
      count++
      const red = id === COLORADO
      const last = runs.at(-1)
      if (last && last.red === red && last.from + last.long === c) last.long++
      else runs.push({ from: c, long: 1, red })
    })
    return runs.map((run) => `${run.from}+${run.long}${run.red ? '!' : ''}`).join(' ')
  })
  console.log(gap, count, 'chairs', grid.flat().filter((s) => s === COLORADO).length, 'in Colorado', new Set(grid.flat().filter(Boolean)).size, 'states')
  return { gap, rows: text.join('/') }
}

// Denver, from Colorado's own corners.
const ring = states.find(({ id }) => id === COLORADO).parts[0][0]
const corner = (sx, sy) => ring.reduce((best, p) => (sx * p[0] + sy * p[1] > sx * best[0] + sy * best[1] ? p : best))
const [nw, ne, sw, se] = [corner(-1, -1), corner(1, -1), corner(-1, 1), corner(1, 1)]
const east = (109.05 - 104.99) / (109.05 - 102.05)
const south = (41 - 39.74) / (41 - 37)
const denver = [0, 1].map((k) => (nw[k] * (1 - east) + ne[k] * east) * (1 - south) + (sw[k] * (1 - east) + se[k] * east) * south)
console.log('Denver', denver)

const out = join(import.meta.dirname, '../../src/pages/consulting/arc/seats.ts')
writeFileSync(out, `/* Made by studio-src/arc-seats/seats.mjs. */
/** Chairs in the shape of the country, in rows of runs. Distances are on a map
    975 wide and 610 high. */
export const WIDE = ${JSON.stringify(lay(11))};
export const NARROW = ${JSON.stringify(lay(17.5))};
export const DENVER = [${denver.map((v) => v.toFixed(1)).join(', ')}] as const;
`)
