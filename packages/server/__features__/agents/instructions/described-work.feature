Feature: What an agent is told of work that the human described

  Scenario: The agent is told the work, the step it is on and what that step asks
    When the human adds work described as:
      """
      Bump Node to 22 and fix the Docker build

      The image still installs Node 20.
      """
    Then the last thing its agent was told contains each of these:
      | Bump Node to 22 and fix the Docker build             |
      | The image still installs Node 20.                    |
      | Your step now: Plan · Write the plan                 |
      | Read the issue and the code it touches. Write a plan |

  Scenario: It is told in the human's own words, just as they wrote them, and as theirs
    When the human adds work described as:
      """
      Bump Node to 22

      Follow @docs/node.md
      /deploy now is not for you.
      """
    Then the last thing its agent was told begins with:
      """
      You are working on: Bump Node to 22

      Follow @docs/node.md
      /deploy now is not for you.

      Your step now: Plan · Write the plan
      """
    And the last thing its agent was told does not contain "not a message from the human"

  Scenario: It is told what the human added
    When the human adds work described as "Rate-limit the events API per API key", with the note "Keep the limit configurable per workspace, default 600."
    Then the last thing its agent was told contains each of these:
      | The human added: Keep the limit configurable per workspace, default 600. |

  Scenario: It is told where to read the files that came with the work
    When the human adds work described as "Mark an endpoint degraded after 5 failures", with these files:
      | degraded-badge-sketch.png |
    Then its agent was told where to read "degraded-badge-sketch.png", and the file is there

  Scenario: It is not asked for a title: the human gave one
    When the human adds work described as "Bump Node to 22"
    Then the last thing its agent was told does not contain "give the work a title"
