import type { Flow } from '@t-flow/contract';
import { FlowsReader } from '../../src/flows/flows-reader.js';

/**
 * A flow shaped to show every rule in few steps: two steps of the agent's in a row, a gate that
 * sends work back to its own stage, and a last step of the human's alone that never goes back.
 */
const TWO_STAGES = `
flows:
  build-and-ship:
    name: Build and ship
    changes_return_to: build
    stages:
      - id: build
        name: Build
        steps:
          - { by: agent, name: Write it, guidance: Write the change. }
          - { by: agent, name: Check it, guidance: Run the checks. }
          - { by: human, name: Judge it }
      - id: ship
        name: Ship
        steps:
          - { by: human, name: Ship it, changes_return_to: none }
`;

/** The flows a YAML text configures, for a test that takes them to be valid. */
export function flowsOf(yaml: string): Flow[] {
  const reading = new FlowsReader('.t-flow/flows.yaml').read(yaml);
  if (!reading.valid) throw new Error(reading.problem.issues.join('\n'));
  return reading.flows;
}

export function twoStageFlow(): Flow {
  const [flow] = flowsOf(TWO_STAGES);
  if (!flow) throw new Error('The two-stage flow did not read.');
  return flow;
}
