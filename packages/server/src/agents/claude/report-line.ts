/** How long a report waits for the agent's account to come to its tool call before it goes ahead. */
const WAIT_FOR_ACCOUNT_MS = 3_000;

/**
 * Keeps what one agent reports in the order it happened. Claude Code tells of an agent on two
 * paths: the account of what it does, a message at a time, and the calls it makes to T-Flow
 * itself (a handoff, a question), which arrive on their own. A call may overtake the message
 * that makes it: so a call waits until the account has come to it, and everything is then
 * reported one thing after the other.
 */
export class ReportLine {
  private last: Promise<unknown> = Promise.resolve();
  private readonly reached = new Set<string>();
  private readonly waiting = new Map<string, () => void>();

  /** Reports something once everything before it is reported. */
  add<Result>(report: () => Promise<Result>): Promise<Result> {
    const result = this.last.then(report, report);
    this.last = result.catch(() => undefined);
    return result;
  }

  /** The account has come to this tool call: what the call reports goes after it. */
  reach(call: string): void {
    this.reached.add(call);
    this.waiting.get(call)?.();
    this.waiting.delete(call);
  }

  /** Reports what a tool call led to, after the account of everything up to that call. */
  async addAfter<Result>(call: string | undefined, report: () => Promise<Result>): Promise<Result> {
    if (call !== undefined && !this.reached.has(call)) {
      await new Promise<void>((resolve) => {
        const giveUp = setTimeout(resolve, WAIT_FOR_ACCOUNT_MS);
        this.waiting.set(call, () => {
          clearTimeout(giveUp);
          resolve();
        });
      });
    }
    return this.add(report);
  }
}
