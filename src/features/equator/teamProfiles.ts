/** The write-up that opens from a photo on the team pages. Each person writes
    their own; only add one they have written or approved. */
export type TeamProfile = {
  about: string;
  /** Group, then what the person does there. Current groups first. */
  clubs: [group: string, role: string][];
  interests?: string;
  /** Shown as "What’s next". */
  next?: string;
};

export const teamProfiles: Record<string, TeamProfile> = {};
