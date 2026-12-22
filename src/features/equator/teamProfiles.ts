/** The write-up that opens from a photo on the team pages, in each person’s own
    words. Someone without one here keeps a plain card, so adding an entry under
    the person’s name is all it takes. */
export type TeamProfile = {
  about: string;
  /** Group, then what the person does there. Current groups first. */
  clubs: [group: string, role: string][];
  interests?: string;
  /** Shown as "What’s next". */
  next?: string;
};

export const teamProfiles: Record<string, TeamProfile> = {};
