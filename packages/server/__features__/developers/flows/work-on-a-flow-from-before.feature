Feature: Work goes on, on a flow that an earlier T-Flow kept with its repositories

  Work keeps the flow that it was added with. An earlier T-Flow let a flow name the repositories that it was
  for, and kept those with the work. The work goes on all the same, and nobody is told of them any more.

  Background:
    Given these flows, each with a step of the agent's and then a gate:
      | flow      |
      | Quick fix |
    And the work "Bump Node to 22" on the flow "Quick fix"

  Scenario Outline: The work is there after the update, and its flow says nothing of repositories: <which>
    When T-Flow is started anew, over a board where the repositories of that flow are kept as '<kept>'
    Then the work is in "switchyard", on the flow "Quick fix"
    And the flow of the work says nothing of repositories

    Examples:
      | which                  | kept           |
      | a flow for one of them | ["switchyard"] |
      | a flow for all of them | null           |

  Scenario: The work goes on to its end, through a request for changes
    Given T-Flow was started anew, over a board where the repositories of that flow are kept as '["switchyard"]'
    And its agent handed over "Node 22"
    And the human asked for changes with the note "The lock file is missing."
    When each step after that is handed over or approved
    Then the work is done, in cycle 2
    And the work is in "switchyard", on the flow "Quick fix"
