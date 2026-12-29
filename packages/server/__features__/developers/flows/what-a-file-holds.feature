Feature: The flows file says which flows there are

  A flow is the stages a piece of work goes through, and the gates where it waits for the human. The
  flows are the human's own, in "~/.t-flow/flows.yaml". Nothing about a flow is in T-Flow itself.

  Rule: A flow has the stages and the steps that are written for it

    Scenario: The steps come in the order of the file, each with who does it and what is said of it
      Given the flows file says:
        """
        flows:
          hardened-change:
            name: Hardened change
            stages:
              - name: Implement
                steps:
                  - { by: agent, name: Implement, guidance: Make the tests pass. }
              - name: Security review
                steps:
                  - { by: agent, name: Run the review, guidance: Start the security-review agent. }
                  - { by: agent, name: Fix the findings, guidance: "Fix each finding, with a test." }
                  - { by: human, name: Approve the review, guidance: You judge the fixes. }
              - name: Release
                steps:
                  - { by: human, name: Merge }
        """
      Then the flow "Hardened change" has these steps, in this order:
        | stage           | step               | by    | guidance                         |
        | Implement       | Implement          | agent | Make the tests pass.             |
        | Security review | Run the review     | agent | Start the security-review agent. |
        | Security review | Fix the findings   | agent | Fix each finding, with a test.   |
        | Security review | Approve the review | human | You judge the fixes.             |
        | Release         | Merge              | human |                                  |

    Scenario: Each flow has stages of its own, whatever their number
      Given the flow "Quick fix" with these steps:
        | stage | step         | by    | guidance      |
        | Fix   | Make the fix | agent | Fix it.       |
        | Check | Look it over | human | You judge it. |
        | Merge | Merge        | human | You merge it. |
      And the flow "GitHub issue" with these steps:
        | stage   | step             | by    | guidance             |
        | Plan    | Write the plan   | agent | Write a plan.        |
        | TDD     | Write the tests  | agent | Write failing tests. |
        | Develop | Implement        | agent | Make them pass.      |
        | Review  | Approve the code | human | You judge the code.  |
        | Merge   | Merge            | human | You merge it.        |
      Then T-Flow has these flows, in this order:
        | flow         | stages                            |
        | Quick fix    | Fix, Check, Merge                 |
        | GitHub issue | Plan, TDD, Develop, Review, Merge |

    Scenario: One stage with one step is enough, and gets its ids from the names
      Given the flows file says:
        """
        flows:
          tiny:
            name: Tiny
            stages:
              - name: Do the work
                steps:
                  - { by: agent, name: Do it, guidance: Do the work. }
        """
      When the human starts T-Flow
      Then T-Flow starts, and nothing is wrong with the flows file
      And the flow "Tiny" has these steps, in this order:
        | stage       | id of the stage | step  | id of the step | by    |
        | Do the work | do-the-work     | Do it | do-it          | agent |
      And the default flow is "Tiny", and no other is

  Rule: The flows are in the order of the file, and one is the default

    Scenario: They are in that order though the id of one is a number
      Given the flows file says:
        """
        flows:
          quick: { name: Quick fix, stages: [{ name: Fix, steps: [{ by: human, name: Fix it }] }] }
          404: { name: Not found, stages: [{ name: Fix, steps: [{ by: human, name: Fix it }] }] }
          close: { name: Close the month, stages: [{ name: Close, steps: [{ by: human, name: Close it }] }] }
          "7": { name: Seven, stages: [{ name: Count, steps: [{ by: human, name: Count to it }] }] }
        """
      Then T-Flow has these flows, in this order:
        | id    | flow            | default |
        | quick | Quick fix       | yes     |
        | 404   | Not found       |         |
        | close | Close the month |         |
        | 7     | Seven           |         |

    Scenario Outline: The default is <which>
      Given these flows, each with a step of the agent's and then a gate:
        | flow            | default |
        | GitHub issue    |         |
        | Quick fix       | <mark>  |
        | Hardened change |         |
      Then the default flow is "<default>", and no other is

      Examples:
        | which                                | mark | default      |
        | the one that is marked               | yes  | Quick fix    |
        | the first of the file, if none is so |      | GitHub issue |

  Rule: T-Flow says where the flows are from

    Scenario: It names the file, and whether anything is wrong with it
      Given these flows, each with a step of the agent's and then a gate:
        | flow      |
        | Quick fix |
      Then T-Flow says that the flows are in "~/.t-flow/flows.yaml", and that nothing is wrong with the file
