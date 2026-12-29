Feature: A step that is the human's alone

  A step of the human's that follows another of theirs has no handoff to judge: they do it themselves, and
  say when it is done. In the flow here that is the last step, "Merge".

  Scenario: The work waits for the human, with nothing handed over
    Given work whose agent is on the step "Write the plan"
    When the work comes to the gate "Merge"
    Then the work waits for the human at the gate "Merge" of the stage "Merge"
    And there is no handoff to judge

  Scenario: The work says what there is to do: what the flow says of the step
    Given work that waits at the gate "Merge"
    Then the work says that this is happening now: "You merge the pull request, then mark the work done."

  Scenario: Work whose last step the human completes is finished
    Given work that waits at the gate "Merge"
    When the human approves
    Then the work is done, in cycle 1
    And the work is on no step and no stage any more
    And it needs nothing of the human
    And the answer to the request says the same of the work
