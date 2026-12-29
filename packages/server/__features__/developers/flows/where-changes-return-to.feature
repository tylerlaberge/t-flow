Feature: A flow says where a request for changes sends the work

  "changes_return_to" names a stage, for a whole flow or for one gate. Below, a stage goes by its id.

  Scenario: To the stage that the gate names, or else the one of its flow. "none" never sends it back
    Given the flows file says:
      """
      flows:
        hardened-change:
          name: Hardened change
          changes_return_to: design
          stages:
            - name: Threat model
              steps:
                - { by: agent, name: List the threats, guidance: List them. }
            - name: Design
              steps:
                - { by: agent, name: Write the design, guidance: Answer the threats. }
                - { by: human, name: Approve the design }
            - name: Implement
              steps:
                - { by: agent, name: Implement, guidance: Make the tests pass. }
                - { by: human, name: Approve the code }
            - name: Security review
              steps:
                - { by: human, name: Approve the review, changes_return_to: implement }
                - { by: human, name: Merge, changes_return_to: none }
      """
    Then the flow "Hardened change" has these steps, in this order:
      | step               | by    | changes return to |
      | List the threats   | agent | nowhere           |
      | Write the design   | agent | nowhere           |
      | Approve the design | human | design            |
      | Implement          | agent | nowhere           |
      | Approve the code   | human | design            |
      | Approve the review | human | implement         |
      | Merge              | human | nowhere           |

  Scenario: To the first stage of the flow, where neither names one
    Given the flows file says:
      """
      flows:
        quick-fix:
          name: Quick fix
          stages:
            - name: Fix
              steps:
                - { by: agent, name: Make the fix, guidance: Fix it. }
            - name: Check
              steps:
                - { by: human, name: Look it over }
      """
    Then the flow "Quick fix" has these steps, in this order:
      | step         | by    | changes return to |
      | Make the fix | agent | nowhere           |
      | Look it over | human | fix               |
