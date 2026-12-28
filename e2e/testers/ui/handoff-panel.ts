import type { Locator } from '@playwright/test';

/**
 * The Handoff tab: what the agent handed over for the human to judge, and under it, always in
 * view, the decision. A step that is the human's alone shows its guidance and one action.
 */
export class HandoffPanel {
  constructor(private readonly panel: Locator) {}

  /** The line over the title: "Handoff · Plan · Approve the plan", or "Your step · Merge". */
  get kicker(): Locator {
    return this.panel.getByText(/^(Handoff|Your step) · /);
  }

  get title(): Locator {
    return this.panel.getByRole('heading', { level: 2 }).first();
  }

  /** The agent's summary, drawn from its markdown. */
  get summary(): Locator {
    return this.panel.getByRole('article', { name: "The agent's summary" });
  }

  /** The links the agent handed over: a pull request, a commit, a file. */
  link(label: string | RegExp): Locator {
    return this.panel.getByRole('list', { name: 'Links' }).getByRole('link', { name: label });
  }

  /** The files handed over with the step. */
  get files(): Locator {
    return this.panel.getByRole('list', { name: 'Handed over with it' }).getByRole('listitem');
  }

  /** The guidance of a step that is the human's alone, from the flow. */
  get guidance(): Locator {
    return this.panel.getByRole('note', { name: 'From the flow' });
  }

  /** Shown when no gate is open. */
  get nothingWaiting(): Locator {
    return this.panel.getByText('Nothing here is waiting on you.');
  }

  /** The last handoff, shown for reference when no gate is open. */
  get lastHandoff(): Locator {
    return this.panel.getByRole('region', { name: /^Last handoff/ });
  }

  // The decision

  private get decision(): Locator {
    return this.panel.getByRole('group', { name: 'Your decision' });
  }

  get note(): Locator {
    return this.decision.getByRole('textbox', { name: 'Note to the agent' });
  }

  /** The line that says where each choice leads. */
  get whereItLeads(): Locator {
    return this.decision.getByRole('note');
  }

  get approve(): Locator {
    return this.decision.getByRole('button', { name: /^Approve/ });
  }

  get requestChanges(): Locator {
    return this.decision.getByRole('button', { name: 'Request changes' });
  }

  /** The second press of a request for changes, which names where the work goes back to. */
  get sendBack(): Locator {
    return this.decision.getByRole('button', { name: /^Send back to / });
  }

  get cancel(): Locator {
    return this.decision.getByRole('button', { name: 'Cancel' });
  }

  get markAsDone(): Locator {
    return this.decision.getByRole('button', { name: 'Mark as done' });
  }

  /** What the footer says once the human has decided. */
  get outcome(): Locator {
    return this.decision.getByRole('status');
  }

  /** The way on to the next thing waiting, offered after a decision. */
  get next(): Locator {
    return this.decision.getByRole('link', { name: /^Next: / });
  }
}
