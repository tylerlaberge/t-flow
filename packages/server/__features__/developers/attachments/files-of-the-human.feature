Feature: The human attaches a file to a piece of work

  Scenario: The file is kept with the work, with who added it and when in the flow
    Given work whose agent is on the step "Write the tests first"
    When the human attaches the file "degraded-badge-sketch.png"
    Then the files of the work are:
      | name                      | kind      | bytes | added by  | stage | cycle | caption |
      | degraded-badge-sketch.png | image/png | 70    | the human | TDD   | 1     |         |
    And the answer to the human says the same of the file

  Scenario: It comes back byte for byte, as the kind of file it is
    Given work whose agent is on the step "Write the plan"
    And the human attached the file "degraded-badge-sketch.png"
    When the file "degraded-badge-sketch.png" is fetched
    Then the whole file is sent, as "image/png"

  Scenario: Finished work takes a file too, which belongs to its last stage
    Given work on the flow "Quick fix" that waits at the gate "Merge"
    And the human approved
    When the human attaches the file "vitest-dlq.log"
    Then the work is done, in cycle 1
    And the files of the work are:
      | name           | added by  | stage |
      | vitest-dlq.log | the human | Merge |

  Scenario: Work that does not exist takes none
    When the human attaches a file to work that does not exist
    Then the request is refused with status 404 and the code "not_found"

  Scenario: A file that does not exist is not found
    When a file that T-Flow does not have is fetched
    Then the answer has the status 404
