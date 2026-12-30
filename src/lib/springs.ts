/** Shared spring settings, so everything on the site moves with the same feel. */

/** Pill edges: the front edge leads, the back edge catches up (settles in about 0.3s). */
export const EDGE_LEAD = { type: "spring", stiffness: 900, damping: 54 } as const;
export const EDGE_TRAIL = { type: "spring", stiffness: 380, damping: 36 } as const;

/** Windows, sheets and drawers. */
export const PANEL = { type: "spring", stiffness: 420, damping: 40 } as const;

/** Things that follow the mouse, then settle back. */
export const FOLLOW = { stiffness: 260, damping: 22 } as const;
