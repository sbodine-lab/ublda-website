/* Draws the dotted map on the Arc Thrift Stores project.
   npm i --no-save us-atlas@3 topojson-client@3, then
   node studio-src/arc-map/dots.mjs
   The outlines are from us-atlas, made from U.S. Census Bureau shapes. */
import { readFileSync, writeFileSync } from 'node:fs'
import { feature } from 'topojson-client'

const atlas = JSON.parse(readFileSync('node_modules/us-atlas/states-albers-10m.json', 'utf8'))
const COLORADO = '08'
const GAP = 11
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
const every = []
const colorado = []
let y = 6
for (let row = 0; y < 606; row++, y += (GAP * Math.sqrt(3)) / 2)
  for (let x = 6 + ((row % 2) * GAP) / 2; x < 970; x += GAP) {
    const state = states.find(({ parts }) => parts.some((rings) => within(rings, x, y)))
    if (!state) continue
    const dot = [Math.round(x * 2) / 2, Math.round(y * 2) / 2]
    every.push(dot)
    if (state.id === COLORADO) colorado.push(dot)
  }
const path = (dots) => dots.map(([x, y]) => `M${x} ${y}h0`).join('')
const picture = (dots) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 975 610"><path d="${path(dots)}" stroke="#000" stroke-width="5.6" stroke-linecap="round"/></svg>\n`
writeFileSync('public/consulting/us-dots.svg', picture(every))
writeFileSync('public/consulting/colorado-dots.svg', picture(colorado))
