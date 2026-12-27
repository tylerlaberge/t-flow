import type { Locator } from '@playwright/test';

/**
 * The timeline of a piece of work: its flow's stages in order, and under each its steps. A
 * step is a node: a circle when the agent does it, a diamond when the human does. Because the
 * shapes cannot be read by a test, each node is named in words, as a screen reader hears it:
 * "Review the tests. You. Waiting." The whole timeline is named for where the work stands.
 */
export class Timeline {
  constructor(private readonly within: Locator) {}

  /** The whole timeline. Its name says where the work stands: assert it with `toHaveAccessibleName`. */
  get all(): Locator {
    return this.within.getByRole('list', { name: / flow[:,]/ });
  }

  /** Every node, in the order of the flow. */
  get nodes(): Locator {
    return this.all.getByRole('img');
  }

  /** The node of the step with this name. Assert its state with `toHaveAccessibleName`. */
  node(stepName: string): Locator {
    return this.all.getByRole('img', { name: new RegExp(`^${escapeRegExp(stepName)}\\. `) });
  }

  /** The names of the stages, as shown over their steps. */
  get stageNames(): Locator {
    return this.all.getByRole('heading');
  }

  /** On a piece of work's own page: each step, with its name and its time under its node. */
  get steps(): Locator {
    return this.all.getByRole('list').getByRole('listitem');
  }

  /** The mark under the rail that shows the last request for changes: from which gate, back to which stage. */
  get sentBack(): Locator {
    return this.within.getByRole('img', { name: /^Sent back from / });
  }

  /** On a piece of work's own page a finished step is a link to that moment in the session. */
  stepLink(stepName: string): Locator {
    return this.all.getByRole('link', { name: new RegExp(`^${escapeRegExp(stepName)}`) });
  }
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
