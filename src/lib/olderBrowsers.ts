// What the site uses and some browsers people still have don't. An iPad from 2014
// stops at Safari 15.8 and Samsung Internet 18 is Chrome 99. Keep each one short.

// Chrome 92 and Samsung Internet 16.
Object.hasOwn ??= (it, key) => Object.prototype.hasOwnProperty.call(it, key)

// Safari 15 and Chrome 102. Without it nobody there sees today's weather.
AbortSignal.timeout ??= (ms) => {
  const stop = new AbortController()
  setTimeout(() => stop.abort(new DOMException('Timed out', 'TimeoutError')), ms)
  return stop.signal
}

// Safari 15, Chrome 98 and Firefox 111. Most 3D stories draw a sign or a poster
// with it, and one missing sign left the whole story as pictures.
CanvasRenderingContext2D.prototype.roundRect ??= function (x, y, w, h, radii = 0) {
  const [a, b = a, c = a, d = b] = [radii].flat() as number[]
  const fit = Math.min(1, w / Math.max(a + b, c + d, w), h / Math.max(a + d, b + c, h))
  this.moveTo(x + a * fit, y)
  this.arcTo(x + w, y, x + w, y + h, b * fit)
  this.arcTo(x + w, y + h, x, y + h, c * fit)
  this.arcTo(x, y + h, x, y, d * fit)
  this.arcTo(x, y, x + w, y, a * fit)
  this.closePath()
}
