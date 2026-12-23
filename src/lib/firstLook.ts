/** True while the page is drawn over the words its file came with. What is on
    screen has been seen already, so it doesn't arrive a second time. */
export const firstLook = { seen: false }

export const alreadySeen = (el: Element) => firstLook.seen && el.getBoundingClientRect().top < innerHeight
