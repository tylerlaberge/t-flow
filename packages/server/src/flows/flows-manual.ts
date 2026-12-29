/**
 * How a flows file is written, as the comments at the top of one: for the developer who edits it,
 * and for Claude when it writes a flow. It is the only manual of the format there is.
 */
export const FLOWS_MANUAL = `# Your flows, for every repository: the stages a piece of work goes through in T-Flow.
#
# Add a flow on the Flows page of the app, by describing it, or write one here. Edit this file to
# change a flow. T-Flow reads it again when you save. Work already on the board keeps the flow it
# started with.
#
# A flow has stages, and a stage has steps. Each step is done by the agent or by you:
#   by: agent   the agent is told the step's guidance, and hands its work over when it is done
#   by: human   a gate: the work waits there until you approve it, or ask for changes
#
# input names what the work of a flow is given as when you add it:
#   input: link          a link to it: an issue on GitHub or GitLab, a ticket in Jira, any other page
#   input: description   the work in your own words
# A flow that names no input takes a description. The agent reads what a link leads to: T-Flow does not.
#
# model names the model the agents of a flow run with, such as opus or claude-opus-5-6. A flow
# that names none runs with the default. A model picked when work is added goes before both.
#
# repositories names those a flow is for, by the name each has on GitHub or by the last part of it:
#   repositories: [switchyard, quietloop/ledger]
# The flow is offered for work there and nowhere else. A flow that names none is for every repository.
#
# changes_return_to names the stage a request for changes sends the work back to. Set it on the
# flow for every gate, or on one step for that gate alone. "none": that step never goes back.
#
# The flow marked "default: true" is the one new work follows unless you pick another. With none
# marked, or in a repository that it is not for, it is the first that is for the repository.
`;
