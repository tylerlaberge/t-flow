Feature: While no gate is open, the Handoff tab says so

  Scenario: It says where the agent is, and which gate comes next
    Given work whose agent is on the step "Implement"
    When the human opens the tab "Handoff" of the work
    Then the Handoff tab says that nothing waits on the human
    And the open tab says "The agent is on Develop · Implement."
    And the open tab says "Its next gate is Review · Approve the code."
    And there is no decision to take

  Scenario: The last handoff can still be read, with what the human decided
    Given work whose agent is on the step "Write the plan"
    And its agent handed over "Plan: rate-limit the events API per API key"
    And the human approved with the note "Good."
    When the human opens the tab "Handoff" of the work
    Then the last handoff says each of these:
      | Plan: rate-limit the events API per API key |
      | You approved                                |
      | Good.                                       |

  Scenario: Before the first handoff there is none to read
    Given work whose agent is on the step "Write the plan"
    When the human opens the tab "Handoff" of the work
    Then the Handoff tab says that nothing waits on the human
    And there is no last handoff to read
