Feature: Where no gate follows a step of the agent's, the agent goes straight on

  Scenario: The agent is on its next step at once, and is told what the flow says of it
    Given work whose agent is on the step "Implement"
    When its agent hands over "Implemented: 9 files, 1 recording"
    Then the work is on the step "Run the code-review agent" of the stage "Review", in cycle 1
    And its agent is working
    And it needs nothing of the human
    And there is no handoff to judge
    And the last thing its agent was told contains each of these:
      | Run the code-review agent     |
      | Start the code-reviewer agent |

  Scenario: What was handed over is kept, though nobody judged it
    Given work whose agent is on the step "Implement"
    When its agent hands over "Implemented: 9 files, 1 recording"
    Then the newest handoff of the work is "Implemented: 9 files, 1 recording", of the step "Implement", and nobody judged it

  Scenario: So it goes within a stage that has two steps of the agent's
    Given work on the flow "Hardened change" whose agent is on the step "Run the security-review agent"
    When its agent hands over "Security review: 4 findings"
    Then the work is on the step "Fix the findings" of the stage "Security review", in cycle 1
    And its agent is working
