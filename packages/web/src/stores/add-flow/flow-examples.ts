/** A description to start a flow from, under the name of the flow it describes. */
export interface FlowExample {
  name: string;
  description: string;
}

export const FLOW_EXAMPLES: FlowExample[] = [
  {
    name: 'GitHub issue',
    description:
      'Work that starts from a GitHub issue. The agent reads the issue and writes a plan, and I approve the plan. It writes failing tests for what the plan promises, and I review them. Then it makes the tests pass and opens a pull request. The code-review agent reviews the change, the agent fixes what it finds, and I approve the code. I merge the pull request myself. When I ask for changes, the work goes back to the plan.',
  },
  {
    name: 'One-off task',
    description:
      'A task I describe in my own words. The agent does it, runs the checks that cover what it changed, and commits. I confirm the result. When I ask for changes, the agent works on it again.',
  },
];
