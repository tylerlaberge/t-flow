Feature: The tab "History" tells what became of the work, cycle by cycle

  Scenario: The newest cycle is first, and each has what happened in it, with what the human wrote
    Given work whose agent is on the step "Write the plan"
    And its agent handed over "Plan: a bucket per API key"
    And the human approved with the note "Good. Keep it per API key."
    And its agent handed over "Tests first: 9 tests in 2 files"
    And the human asked for changes with the note "Replays must keep their key."
    When the human opens the tab "History" of the work
    Then the history has these cycles, from the top:
      | cycle   | how it stands                    |
      | Cycle 2 | now                              |
      | Cycle 1 | ended when you asked for changes |
    And cycle 2 of the history is, newest first:
      | what happened                         | note |
      | Agent working · Plan · Write the plan |      |
    And cycle 1 of the history is, newest first:
      | what happened                                            | links to | note                         |
      | You requested changes at Review the tests · back to Plan | handoff  | Replays must keep their key. |
      | Tests first: 9 tests in 2 files                          |          |                              |
      | You approved: Approve the plan                           | handoff  | Good. Keep it per API key.   |
      | Plan: a bucket per API key                               |          |                              |
      | You added the work                                       |          |                              |

  Scenario: A decision leads to the handoff that was judged
    Given work whose agent is on the step "Write the plan"
    And its agent handed over "Plan: a bucket per API key"
    And the human approved
    And the human opened the tab "History" of the work
    When the human follows the link "handoff" of cycle 1 of the history
    Then the tab "Handoff" is open
    And the title of the handoff is "Plan: a bucket per API key"

  Scenario: That holds where a later handoff waits on the human now
    Given work whose agent is on the step "Write the plan"
    And its agent handed over "Plan: a bucket per API key"
    And the human approved
    And its agent handed over "Tests first: 9 tests in 2 files"
    And the human opened the tab "History" of the work
    When the human follows the link "handoff" of cycle 1 of the history
    Then the tab "Handoff" is open
    And the title of the handoff is "Plan: a bucket per API key"
