Feature: The human asks for changes on the page of the work

  Scenario: They are asked for a note first, and told what will happen
    Given work that waits at the gate "Review the tests"
    And the human is on the page of the work
    When the human presses "Request changes" under the handoff
    Then the cursor is in the note
    And under the handoff it says "Asking for changes sends this work back to Plan and starts cycle 2."
    And under the handoff are these buttons:
      | Cancel            |
      | Send back to Plan |
    And the button "Send back to Plan" under the handoff is off

  Scenario: Once there is a note, the work can be sent back with it
    Given work that waits at the gate "Review the tests"
    And the human is on the page of the work
    And the human pressed "Request changes" under the handoff
    And the human wrote the note "Replays must keep their key."
    When the human presses "Send back to Plan" under the handoff
    Then the human is told of the decision: "Sent back to Plan. Cycle 2 has started, opening with your note."
    And the head of the page shows "Cycle 2"
    And the timeline on the page says "GitHub issue flow, cycle 2: stage 1 of 5, Plan. Agent working: Write the plan."
    And the work is on the step "Write the plan", in cycle 2, with its agent working
    And its agent was told "Replays must keep their key."

  Scenario: A note that was written before is kept, and will do
    Given work that waits at the gate "Review the tests"
    And the human is on the page of the work
    And the human wrote the note "Replays must keep their key."
    When the human presses "Request changes" under the handoff
    Then the note still says "Replays must keep their key."
    And the button "Send back to Plan" under the handoff is on

  Scenario: Cancel leads back to the two choices, and nothing is sent
    Given work that waits at the gate "Review the tests"
    And the human is on the page of the work
    And the human pressed "Request changes" under the handoff
    When the human presses "Cancel" under the handoff
    Then under the handoff are these buttons:
      | Request changes |
      | Approve         |
    And the work still waits at "Review the tests", in cycle 1
