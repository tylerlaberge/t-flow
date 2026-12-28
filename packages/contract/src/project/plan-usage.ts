/** How much of one limit is used, and when it starts again. */
export interface LimitUsage {
  /** From 0 to 100. */
  percent: number;
  /** An ISO 8601 time. `null`: not known, as before anything is used. */
  resetsAt: string | null;
}

/** The limits of a Claude plan that every agent counts against. `null`: Claude does not say. */
export interface PlanUsage {
  /** The limit over five hours. */
  fiveHour: LimitUsage | null;
  /** The limit over a week. */
  week: LimitUsage | null;
}
