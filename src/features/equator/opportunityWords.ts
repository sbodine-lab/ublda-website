import { forDisabled, type Opportunity } from "./opportunityList.ts";
import { searchable, type Searchable } from "./search.ts";

const texts = new Map<Opportunity, { title: Searchable; all: Searchable }>();
/** The words a listing can be found by, worked out at the first search. Listings
    name one disability, such as "legally blind", so the general words are added. */
export function wordsOf(o: Opportunity) {
  let words = texts.get(o);
  if (!words) {
    const title = [o.name, o.org, o.hook, o.type].filter(Boolean).join(" ");
    words = {
      title: searchable(title),
      all: searchable([title, o.summary, o.writeup, o.get, o.who, ...o.fields, o.note, o.tags, o.pay, o.place, o.only, o.when, forDisabled(o) && "disability disabilities disabled"].filter(Boolean).join(" ")),
    };
    texts.set(o, words);
  }
  return words;
}
