import type { Locator } from '@playwright/test';
import type { TFlowApp } from '@t-flow/testing/ui/t-flow-app';

/** A button of the decision under the handoff, by its name. "Approve" has its keys written after it. */
export function decisionButton({ work }: TFlowApp, name: string): Locator {
  return work.panel
    .getByRole('group', { name: 'Your decision' })
    .getByRole('button', { name: name === 'Approve' ? /^Approve/ : name, exact: true });
}
