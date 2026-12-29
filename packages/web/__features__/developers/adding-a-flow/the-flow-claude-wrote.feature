Feature: The form shows the flow that Claude wrote, before it is added

  The flow is drawn as the Flows view draws one. "Bug fix" is for work given as a description. In the
  stage "Reproduce" the agent writes a failing test. In the stage "Fix" the agent fixes the bug, and
  then the human looks it over.

  Background:
    Given the Add a flow form shows the flow "Bug fix", which Claude wrote

  Scenario: It says what the flow is for, what it takes, and its shape in a line
    Then the flow in the form says each of these:
      | For a bug: reproduce it in a test, fix it, and have the fix looked over. |
      | Takes a description                                                      |
      | 2 stages · 3 steps · 1 gate                                              |

  Scenario: Its stages and steps are drawn as a timeline, with who does each
    Then the timeline of the flow in the form is named "Bug fix flow: 2 stages."
    And it has these stages, in this order:
      | Reproduce |
      | Fix       |
    And it has these steps, in this order:
      | Write a failing test. Agent. |
      | Fix the bug. Agent.          |
      | Look it over. You.           |

  Scenario: A table has what the agent is told at each step, and where changes return
    Then the table of the flow in the form has these steps, in this order:
      | who   | step                 | what the agent is told, or what you judge                     | if you request changes |
      | Agent | Write a failing test | Reproduce the bug in a test that fails. Change no other code. | no gate                |
      | Agent | Fix the bug          | Make the failing test pass, then run the checks.              | no gate                |
      | You   | Look it over         | You judge the fix and the test that proves it.                | back to Reproduce      |
