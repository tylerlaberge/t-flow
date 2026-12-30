Feature: What the timeline draws of a piece of work

  This is the timeline by itself, with no server and no page, drawn at noon. The step that the work stands at
  began two minutes before noon, and each step before that took four minutes.

  Scenario Outline: Of work that is <state> at "<step>", it says where that is
    Given drawn at noon: work that is <state> at the step "<step>"
    Then the timeline is called "GitHub issue flow: <says>"

    Examples:
      | state   | step             | says                                                                  |
      | working | Implement        | stage 3 of 5, Develop. Agent working: Implement.                      |
      | waiting | Review the tests | stage 2 of 5, TDD. Waiting on you: Review the tests.                  |
      | asking  | Implement        | stage 3 of 5, Develop. The agent is asking you a question: Implement. |
      | failed  | Write the plan   | stage 1 of 5, Plan. Failed: Write the plan.                           |

  Scenario: Of finished work it says that all stages are done
    Given drawn at noon: work that is done, on the flow "Quick fix"
    Then the timeline is called "Quick fix flow: all 3 stages done."

  Scenario: Each step says who does it, how far it is, and how long that took
    Given drawn at noon: work that is waiting at the step "Review the tests"
    Then its steps are called:
      | Write the plan. Agent. Done in 4m.             |
      | Approve the plan. You. Approved after 4m.      |
      | Write the tests first. Agent. Done in 4m.      |
      | Review the tests. You. Waiting on you 2m.      |
      | Implement. Agent. Not started.                 |
      | Run the code-review agent. Agent. Not started. |
      | Approve the code. You. Not started.            |
      | Merge. You. Not started.                       |

  Scenario: A step of the human's own is done and not approved, since there was nothing to judge
    Given drawn at noon: work that is done, on the flow "Quick fix"
    Then its steps are called:
      | Make the fix. Agent. Done in 4m.      |
      | Run the checks. Agent. Done in 4m.    |
      | Look it over. You. Approved after 4m. |
      | Merge. You. Done.                     |

  Scenario: A step of the agent's is a circle and one of the human's a diamond, each drawn as far as it is
    Given drawn at noon: work that is working at the step "Write the tests first"
    Then its steps are drawn like this:
      | step                      | shape   | drawn as    |
      | Write the plan            | circle  | done        |
      | Approve the plan          | diamond | done        |
      | Write the tests first     | circle  | working     |
      | Review the tests          | diamond | not started |
      | Implement                 | circle  | not started |
      | Run the code-review agent | circle  | not started |
      | Approve the code          | diamond | not started |
      | Merge                     | diamond | not started |
    And its stages are drawn like this:
      | stage   | steps | drawn as        |
      | Plan    | 2     | done            |
      | TDD     | 2     | the current one |
      | Develop | 1     | still to do     |
      | Review  | 2     | still to do     |
      | Merge   | 1     | still to do     |

  Scenario: A flow of another shape is drawn in that shape
    Given drawn at noon: work that is working at the step "Make the fix" of the flow "Quick fix"
    Then the timeline is called "Quick fix flow: stage 1 of 3, Fix. Agent working: Make the fix."
    And its stages are drawn like this:
      | stage | steps | drawn as        |
      | Fix   | 1     | the current one |
      | Check | 2     | still to do     |
      | Merge | 1     | still to do     |

  Scenario: A flow by itself, as the Flows view has it, says nothing of any progress
    Given drawn by itself: the flow "GitHub issue"
    Then the timeline is called "GitHub issue flow: 5 stages."
    And its steps are called:
      | Write the plan. Agent.            |
      | Approve the plan. You.            |
      | Write the tests first. Agent.     |
      | Review the tests. You.            |
      | Implement. Agent.                 |
      | Run the code-review agent. Agent. |
      | Approve the code. You.            |
      | Merge. You.                       |

  Rule: After a request for changes the way back is drawn

    Scenario: From the gate that sent the work back, to the stage that it went back to
      Given drawn at noon: work that is working at the step "Write the plan"
      And it was sent back from "Approve the code" to "Plan", in cycle 1
      Then the timeline is called "GitHub issue flow, cycle 2: stage 1 of 5, Plan. Agent working: Write the plan."
      And it has the mark "Sent back from Approve the code to Plan, in cycle 1."
      And the way back is drawn under these steps, from the last to the first:
        | Write the plan            |
        | Approve the plan          |
        | Write the tests first     |
        | Review the tests          |
        | Implement                 |
        | Run the code-review agent |
        | Approve the code          |
      And its steps are called:
        | Write the plan. Agent. Working 2m.                                |
        | Approve the plan. You. Not started.                               |
        | Write the tests first. Agent. Not started.                        |
        | Review the tests. You. Not started.                               |
        | Implement. Agent. Not started.                                    |
        | Run the code-review agent. Agent. Not started.                    |
        | Approve the code. You. Not started. Changes requested in cycle 1. |
        | Merge. You. Not started.                                          |

    Scenario: Of work that was never sent back there is no such mark
      Given drawn at noon: work that is waiting at the step "Approve the code"
      Then it has no mark of having been sent back
