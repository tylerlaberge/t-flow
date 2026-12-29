Feature: A step that is the human's alone has one button, that says it is done

  Such a step follows another of the human's, so there is nothing to judge. In the flow "GitHub issue" that is
  the last one, "Merge".

  Scenario: It says what the flow says of it, and cannot be sent back
    Given work that waits at the gate "Merge"
    When the human opens the page of the work
    Then the handoff is headed "Your step · Merge"
    And the step says what the flow says of it: "You merge the pull request, then mark the work done."
    And under the handoff are these buttons:
      | Mark as done |

  Scenario: The pull request of the work is beside that button
    Given work whose agent is on the step "Run the code-review agent"
    And its agent handed over "Code review: no findings", with these links:
      | label        | link                                             |
      | pull request | https://github.com/quietloop/switchyard/pull/441 |
    And the work came to the gate "Merge"
    When the human opens the page of the work
    Then the step has the button "Open PR #441", which leads to "https://github.com/quietloop/switchyard/pull/441"

  Scenario: The last step, marked as done, finishes the work
    Given work that waits at the gate "Merge"
    And the human is on the page of the work
    When the human presses "Mark as done" under the handoff
    Then the head of the page says "Done"
    And the timeline on the page says "GitHub issue flow: all 5 stages done."
    And the work is done

  Scenario: A last step that follows one of the agent's is a gate like any other
    Given work on the flow "Hardened change" that waits at the gate "Sign off and merge"
    When the human opens the page of the work
    Then the handoff is headed "Handoff · Release sign-off · Sign off and merge"
    And the title of the handoff is "Run the load profile: handed over"
    And under the handoff are these buttons:
      | Request changes |
      | Approve         |
