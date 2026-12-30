Feature: Work goes through a flow of any shape, and stops at its gates alone

  Scenario: Three stages: the work takes each step in order, and waits for the human at the last two
    Given work on the flow "Quick fix" whose agent is on the step "Make the fix"
    When each step of the work is handed over or approved, to the end
    Then these were the steps of the work, in this order:
      | step           | done by   |
      | Make the fix   | the agent |
      | Run the checks | the agent |
      | Look it over   | the human |
      | Merge          | the human |
    And the work is done, in cycle 1

  Scenario: Seven stages: the work stops at each of the five gates, and nowhere else
    Given work on the flow "Hardened change" whose agent is on the step "Draft the threat model"
    When each step of the work is handed over or approved, to the end
    Then these were the steps of the work, in this order:
      | step                          | done by   |
      | Draft the threat model        | the agent |
      | Approve the threat model      | the human |
      | Write the design note         | the agent |
      | Approve the design            | the human |
      | Write failing tests           | the agent |
      | Review the tests              | the human |
      | Implement                     | the agent |
      | Run the security-review agent | the agent |
      | Fix the findings              | the agent |
      | Approve the security review   | the human |
      | Run the load profile          | the agent |
      | Sign off and merge            | the human |
    And the work is done, in cycle 1
