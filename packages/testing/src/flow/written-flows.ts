// What Claude writes when it is asked for a flow, as the tests have it written: a flows file
// that holds the one flow. Each is read by a test as the thing its name says.

/** A flow of two stages: the agent reproduces a bug and fixes it, and the human looks it over. */
export const BUG_FIX = `flows:
  bug-fix:
    name: Bug fix
    description: "For a bug: reproduce it in a test, fix it, and have the fix looked over."
    input: description
    changes_return_to: reproduce
    stages:
      - id: reproduce
        name: Reproduce
        steps:
          - by: agent
            name: Write a failing test
            guidance: Reproduce the bug in a test that fails. Change no other code.
      - id: fix
        name: Fix
        steps:
          - by: agent
            name: Fix the bug
            guidance: Make the failing test pass, then run the checks.
          - by: human
            name: Look it over
            guidance: You judge the fix and the test that proves it.
`;

/** The same flow after the human asked for a gate on the test: one more step, of theirs. */
export const BUG_FIX_WITH_A_GATE_ON_THE_TEST = `flows:
  bug-fix:
    name: Bug fix
    description: "For a bug: reproduce it in a test you approve, fix it, and have the fix looked over."
    input: description
    changes_return_to: reproduce
    stages:
      - id: reproduce
        name: Reproduce
        steps:
          - by: agent
            name: Write a failing test
            guidance: Reproduce the bug in a test that fails. Change no other code.
          - by: human
            name: Approve the test
            guidance: You judge whether the test shows the bug.
      - id: fix
        name: Fix
        steps:
          - by: agent
            name: Fix the bug
            guidance: Make the failing test pass, then run the checks.
          - by: human
            name: Look it over
            guidance: You judge the fix and the test that proves it.
`;

/** A flow whose work starts from a link. */
export const TRIAGE = `flows:
  triage:
    name: Triage
    description: "For a new issue: say what it would take, and wait for a decision."
    input: link
    stages:
      - name: Size it
        steps:
          - by: agent
            name: Estimate the issue
            guidance: Read the issue and the code it touches. Say what it would take. Change no code.
          - by: human
            name: Decide
`;

/** A flow that names nothing it takes, and no stage ids. */
export const SPIKE = `flows:
  spike:
    name: Spike
    stages:
      - name: Try it
        steps:
          - by: agent
            name: Build the quickest thing that answers the question
            guidance: Answer the question with the least code that can. Say what you learned.
`;

/** Not a flow T-Flow can run: its one stage has no steps. */
export const STAGE_WITH_NO_STEPS = `flows:
  bug-fix:
    name: Bug fix
    stages:
      - name: Fix
        steps: []
`;

/** Not a flow T-Flow can run: changes return to a stage it does not have. */
export const RETURNS_NOWHERE = `flows:
  bug-fix:
    name: Bug fix
    changes_return_to: nowhere
    stages:
      - name: Fix
        steps:
          - { by: agent, name: Fix the bug, guidance: Fix it. }
          - { by: human, name: Look it over }
`;

/** Not a flow T-Flow can run: it names the repositories that it is for, and a flow is for all of them. */
export const NAMES_REPOSITORIES = BUG_FIX.replace(
  '    input:',
  '    repositories: [switchyard]\n    input:',
);

/** Not YAML at all. */
export const NOT_YAML = 'flows: [';

/** Two flows, where one was asked for. */
export const TWO_FLOWS = `${BUG_FIX}${SPIKE.replace('flows:\n', '')}`;

/** A flow with words around it, as a model writes when it is being helpful. */
export const WITH_WORDS_AROUND_IT = `Here is the flow you described:

\`\`\`yaml
${BUG_FIX}\`\`\`

Tell me if a step should be yours.
`;
