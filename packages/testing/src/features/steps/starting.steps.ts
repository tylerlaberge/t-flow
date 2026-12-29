import { Given } from 'quickpickle';
import type { TFlowWorld } from '../t-flow-world.js';

Given('there is room for {int} agent(s) at once', (world: TFlowWorld, agentLimit: number) => {
  world.startsWith({ agentLimit });
});
