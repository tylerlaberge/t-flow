Feature: The human adds work in their own words

  Adding work puts it on the board and starts an agent on its first step. The first line of the
  description is the title.

  Scenario: The work starts at the first step of the default flow, with its agent working
    When the human adds work described as "Rate-limit the events API per API key"
    Then the work is on the step "Write the plan" of the stage "Plan", in cycle 1
    And the work follows the flow "GitHub issue"
    And its agent is working
    And it needs nothing of the human
    And the work says that the human described it

  Scenario: The title is the first line, and the rest stays in the description
    When the human adds work described as:
      """
      Bump Node to 22 and fix the Docker build

      The image still installs Node 20.
      """
    Then the work is called "Bump Node to 22 and fix the Docker build"
    And the description of the work is:
      """
      Bump Node to 22 and fix the Docker build

      The image still installs Node 20.
      """

  Scenario: Its agent cannot give it another title
    Given work described as "Bump Node to 22"
    When its agent gives the work the title "Upgrade the runtime"
    Then the request is refused with status 409 and the code "named_by_human"
    And the work is called "Bump Node to 22"

  Scenario: The work keeps what the human added for the agent
    When the human adds work described as "Rate-limit the events API per API key", with the note "Keep the limit configurable per workspace, default 600."
    Then the note of the work is "Keep the limit configurable per workspace, default 600."

  Scenario: Work is on the board from then on, in the order in which it was added
    Given work described as "Rate-limit the events API per API key"
    When the human adds work described as "CSV export for the delivery log"
    Then the board has this work, in this order:
      | Rate-limit the events API per API key |
      | CSV export for the delivery log       |

  Rule: Files that come with the work are the human's

    Scenario: They are attached to the work
      When the human adds work described as "Mark an endpoint degraded after 5 failures", with these files:
        | degraded-badge-sketch.png |
        | failure-streak-query.sql  |
      Then the work says that it has 2 files, and they are:
        | file                      | added by | in the stage |
        | degraded-badge-sketch.png | you      |              |
        | failure-streak-query.sql  | you      |              |
