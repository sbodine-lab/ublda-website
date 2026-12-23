import type { Values } from './siteForms'

/** Unsent answers, so leaving a form and coming back loses nothing. They live
    in the open tab only and go once a form is sent. Nothing is stored. */
export const drafts = new Map<string, Values>()
