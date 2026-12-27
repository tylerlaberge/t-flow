/**
 * The flows file T-Flow writes the first time it starts in a repository: a flow for work from a
 * GitHub issue and one for a task described in words, for the developer to edit. Its comments
 * are the only manual of the format a developer needs.
 */
export const DEFAULT_FLOWS = `# The flows of this repository: the stages a piece of work goes through in T-Flow.
#
# Edit this file to change a flow. T-Flow reads it again when you save. Work already on the
# board keeps the flow it started with.
#
# A flow has stages, and a stage has steps. Each step is done by the agent or by you:
#   by: agent   the agent is told the step's guidance, and hands its work over when it is done
#   by: human   a gate: the work waits there until you approve it, or ask for changes
#
# input names what the work of a flow is given as when you add it:
#   input: issue         a GitHub issue, by its link or number
#   input: description   the work in your own words
# A flow that names no input takes a description.
#
# model names the model the agents of a flow run with, such as opus or claude-opus-5-6. A flow
# that names none runs with the default. A model picked when work is added goes before both.
#
# changes_return_to names the stage a request for changes sends the work back to. Set it on the
# flow for every gate, or on one step for that gate alone. "none": that step never goes back.
# The flow marked "default: true" is the one new work follows unless you pick another.

flows:
  github-issue:
    name: GitHub issue
    description: "For work that starts from an issue: plan it, pin it with tests, build it, review it, merge it."
    default: true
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
              Use the t-flow:tdd skill, first half. Write failing tests that pin what the plan promises.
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
              Use the t-flow:tdd skill, second half. Make the tests pass without changing them. Record a
              video or screenshots that show the feature working, and attach them.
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

  one-off:
    name: One-off task
    description: "For a task with no issue: the agent does what you describe, and you confirm it."
    input: description
    changes_return_to: work
    stages:
      - id: work
        name: Work
        steps:
          - by: agent
            name: Do the task
            guidance: |
              Do the task as it is described, and nothing beyond it. The description is all there
              is, so ask when it leaves open something that matters. If you changed files, run the
              checks that cover them and commit on your branch. Say what you did and how you
              checked it.
      - id: review
        name: Review
        steps:
          - by: human
            name: Confirm the result
            guidance: You judge the result, and merge the branch if there is one to merge.
`;
