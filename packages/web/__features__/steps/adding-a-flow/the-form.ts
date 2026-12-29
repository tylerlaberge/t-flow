import { FlowsFileBefore } from '@t-flow/testing/features/flows-file-before';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';

/** The Add a flow form, whether it is open or not. */
export const formOf = async (world: TFlowWorld) => (await world.app()).addFlow;

/** Opens the form from the Flows view. What the flows file says until then is what it "was". */
export async function openForm(world: TFlowWorld): Promise<void> {
  await world.its(FlowsFileBefore).note();
  const app = await world.app();
  await app.openFlows();
  await app.flows.addFlow.click();
}
