/** The most options a question can have in a story with one shared model. */
export const PICKS = 16;
/** Every choice in such a story as one number, for its model. */
export const packPicks = (picks: number[]) => picks.reduce((sum, pick, i) => sum + pick * PICKS ** i, 0);
