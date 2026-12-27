export interface HistoryEvent {
  what: 'added' | 'step-done' | 'approved' | 'changes-requested' | 'marked-done' | 'now';
  /** When it happened, as an ISO 8601 time. For `now`: when the current step began. */
  at: string;
  stage: string | null;
  step: string | null;
  by: 'you' | 'agent';
  note: string | null;
  /** The handoff judged at this event, or made by it. */
  handoff: string | null;
}

export interface HistoryCycle {
  cycle: number;
  current: boolean;
  /** Newest first. */
  events: HistoryEvent[];
}

export interface History {
  /** Newest cycle first. */
  cycles: HistoryCycle[];
}
