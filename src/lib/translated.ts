/* Google Translate and Edge put their own element in the place of each piece of
   text. React still holds the old text, and an error when it takes that away or
   puts something before it would take the whole page down. Here the page carries
   on. Text that changes should be alone in its element, where React writes over
   whatever is there. */
const { removeChild, insertBefore } = Node.prototype

Node.prototype.removeChild = function <T extends Node>(child: T): T {
  return child.parentNode === this ? (removeChild.call(this, child) as T) : child
}

Node.prototype.insertBefore = function <T extends Node>(added: T, before: Node | null): T {
  return insertBefore.call(this, added, before?.parentNode === this ? before : null) as T
}
