/** True while the page is drawn over the words its file came with. What is on
    screen has been seen already, so it doesn't arrive a second time. */
export const firstLook = { seen: false, rows: [] as Element[] }

/** Notes which rows are on screen. It has to happen before the styles are swapped,
    because a question after that makes a slow phone lay out the old page once more. */
export function noteRows(root: HTMLElement) {
  firstLook.rows = [...root.querySelectorAll('ul')].filter((it) => {
    const { top, bottom } = it.getBoundingClientRect()
    return bottom > 0 && top < innerHeight
  })
}

export const alreadySeen = (el: Element) => firstLook.seen && el.getBoundingClientRect().top < innerHeight

/** For rows in a new order every visit. One that is on screen while the code
    arrives keeps the order it has, so nobody turns into someone else in front of
    the reader. `mark` is something only that item's HTML holds. */
export function orderSeen<T>(fresh: T[], row: string, mark: (item: T) => string): T[] {
  const shown = firstLook.seen && firstLook.rows.find((it) => it.matches(row))
  if (!shown) return fresh
  const items = [...shown.children].map((it) => it.innerHTML)
  const place = (item: T) => items.findIndex((html) => html.includes(mark(item)))
  return [...fresh].sort((a, b) => place(a) - place(b))
}
