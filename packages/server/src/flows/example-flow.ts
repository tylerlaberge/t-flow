/** A flows file with one good flow in it, for Claude to see how one is written. */
export const EXAMPLE_FLOW = `flows:
  github-issue:
    name: GitHub issue
    description: "For work that starts from an issue: plan it, pin it with tests, build it, review it, merge it."
    input: issue
    changes_return_to: plan
    stages:
      - id: plan
        name: Plan
        steps:
          - by: agent
            name: Write the plan
            guidance: |
              Read the issue and the code it touches. Write a plan: the goal, the approach, the
              files, the tests you will write first, and what you need to ask. Change no code.
          - by: human
            name: Approve the plan
            guidance: You judge the plan the agent hands over.
      - id: tdd
        name: TDD
        steps:
          - by: agent
            name: Write the tests first
            guidance: |
              Write failing tests that pin what the plan promises, before any of it is built.
              Commit them alone, as the first commit, and open a draft pull request. Do not implement.
          - by: human
            name: Review the tests
            guidance: "You judge the tests: the commit, its files and its diff."
      - id: develop
        name: Develop
        steps:
          - by: agent
            name: Implement
            guidance: |
              Make the approved tests pass without changing them. Record a video or screenshots
              that show the feature working, and attach them.
      - id: review
        name: Review
        steps:
          - by: agent
            name: Run the code-review agent
            guidance: |
              Start the t-flow:code-reviewer agent on the diff against the base branch. Fix what it finds
              that belongs to this work. List what does not.
          - by: human
            name: Approve the code
            guidance: "You judge the code: the pull request, the findings and the recordings."
      - id: merge
        name: Merge
        steps:
          - by: human
            name: Merge
            guidance: You merge the pull request, then mark the work done.
            changes_return_to: none
`;
