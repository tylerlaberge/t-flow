import type { Actor, Flow } from '@t-flow/contract';

type StepSketch = [by: Actor, name: string, changesReturnTo?: string | null];

/** Builds a flow from a sketch: each stage's name, and its steps as `[who, name]`. */
export function flowOf(
  name: string,
  stages: Record<string, StepSketch[]>,
  returnsTo: string,
): Flow {
  const idOf = (text: string) => text.toLowerCase().replaceAll(' ', '-');
  return {
    id: idOf(name),
    name,
    description: '',
    default: false,
    input: 'description',
    model: null,
    repositories: null,
    stages: Object.entries(stages).map(([stageName, steps]) => ({
      id: idOf(stageName),
      name: stageName,
      steps: steps.map(([by, stepName, changesReturnTo], index) => ({
        id: `${idOf(stageName)}-${index + 1}`,
        name: stepName,
        by,
        guidance: '',
        changesReturnTo:
          by === 'agent' ? null : changesReturnTo === undefined ? idOf(returnsTo) : changesReturnTo,
      })),
    })),
  };
}

/** The owner's five-stage flow, as in the end-to-end tests. */
export const githubIssue = flowOf(
  'GitHub issue',
  {
    Plan: [
      ['agent', 'Write the plan'],
      ['human', 'Approve the plan'],
    ],
    TDD: [
      ['agent', 'Write the tests first'],
      ['human', 'Review the tests'],
    ],
    Develop: [['agent', 'Implement']],
    Review: [
      ['agent', 'Run the code-review agent'],
      ['human', 'Approve the code'],
    ],
    Merge: [['human', 'Merge', null]],
  },
  'Plan',
);

/** A short flow of another shape: three stages, one of them a single step of the agent's. */
export const quickFix = flowOf(
  'Quick fix',
  {
    Fix: [['agent', 'Make the fix']],
    Check: [
      ['agent', 'Run the checks'],
      ['human', 'Look it over'],
    ],
    Merge: [['human', 'Merge', null]],
  },
  'Fix',
);
