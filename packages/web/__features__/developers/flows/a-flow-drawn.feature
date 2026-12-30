Feature: The Flows view draws each flow, and has its steps in a table

  In the drawing each stage has its steps under it: a circle is the agent's, a diamond the human's. "You"
  are the human. Each step is named in words too, as below.

  Rule: The whole of a flow can be seen there

    Background:
      Given the flow "GitHub issue" with these steps:
        | stage   | step                      | by    | guidance                          | changes return to |
        | Plan    | Write the plan            | agent | Read the issue, and write a plan. |                   |
        | Plan    | Approve the plan          | human | You judge the plan.               |                   |
        | TDD     | Write the tests first     | agent | Write tests that fail.            |                   |
        | TDD     | Review the tests          | human | You judge the tests.              |                   |
        | Develop | Implement                 | agent | Make the tests pass.              |                   |
        | Review  | Run the code-review agent | agent | Fix what it finds.                |                   |
        | Review  | Approve the code          | human | You judge the code.               |                   |
        | Merge   | Merge                     | human | You merge the pull request.       | none              |

    Scenario: Its shape is summed up in a line
      Given these flows, each with a step of the agent's and then a gate:
        | flow      |
        | Quick fix |
      When the human opens the Flows view
      Then the Flows view says "5 stages · 8 steps · 4 gates" of the flow "GitHub issue"
      And the Flows view says "1 stage · 2 steps · 1 gate" of the flow "Quick fix"

    Scenario: The drawing has its stages, and its steps with who does each
      When the human opens the Flows view
      Then the drawing of the flow "GitHub issue" is named "GitHub issue flow: 5 stages."
      And the drawing of the flow "GitHub issue" has these stages, in this order:
        | Plan    |
        | TDD     |
        | Develop |
        | Review  |
        | Merge   |
      And the drawing of the flow "GitHub issue" has these steps, in this order:
        | Write the plan. Agent.            |
        | Approve the plan. You.            |
        | Write the tests first. Agent.     |
        | Review the tests. You.            |
        | Implement. Agent.                 |
        | Run the code-review agent. Agent. |
        | Approve the code. You.            |
        | Merge. You.                       |

    Scenario: A legend says which of the two shapes is whose
      When the human opens the Flows view
      Then the Flows view says "a step the Agent does" of the flow "GitHub issue"
      And the Flows view says "a step you do: a gate" of the flow "GitHub issue"

    Scenario: The table has what the agent is told at each step, or what the human judges
      When the human opens the Flows view
      Then the table of the flow "GitHub issue" is this:
        | Stage           | Who   | Step                      | What the agent is told, or what you judge | If you request changes |
        | Plan stage 1    | Agent | Write the plan            | Read the issue, and write a plan.         | no gate                |
        |                 | You   | Approve the plan          | You judge the plan.                       | back to Plan           |
        | TDD stage 2     | Agent | Write the tests first     | Write tests that fail.                    | no gate                |
        |                 | You   | Review the tests          | You judge the tests.                      | back to Plan           |
        | Develop stage 3 | Agent | Implement                 | Make the tests pass.                      | no gate                |
        | Review stage 4  | Agent | Run the code-review agent | Fix what it finds.                        | no gate                |
        |                 | You   | Approve the code          | You judge the code.                       | back to Plan           |
        | Merge stage 5   | You   | Merge                     | You merge the pull request.               | cannot go back         |

    Scenario: Where every gate sends work back to one stage, a line says so
      Given these flows, each with a step of the agent's and then a gate:
        | flow      |
        | Quick fix |
      When the human opens the Flows view
      Then the Flows view says "Changes requested at any gate go back to Plan" of the flow "GitHub issue"
      And the Flows view says "Changes requested at any gate go back to Work" of the flow "Quick fix"

  Rule: A flow may be long, and its gates may differ

    Background:
      Given the flow "Hardened change" with these steps:
        | stage                    | step                          | by    | guidance                | changes return to |
        | Threat model             | Draft the threat model        | agent | List what can go wrong. |                   |
        | Threat model             | Approve the threat model      | human | You judge that.         | threat-model      |
        | Design                   | Write the design note         | agent | Answer the threats.     |                   |
        | Design                   | Approve the design            | human | You judge the note.     | design            |
        | Tests first              | Write failing tests           | agent | Write tests that fail.  |                   |
        | Tests first              | Review the tests              | human | You judge the tests.    | design            |
        | Implement                | Implement                     | agent | Make them pass.         |                   |
        | Security review          | Run the security-review agent | agent | Hold it to the threats. |                   |
        | Security review          | Fix the findings              | agent | Fix each finding.       |                   |
        | Security review          | Approve the security review   | human | You judge the fixes.    | implement         |
        | Performance verification | Run the load profile          | agent | Compare the two.        |                   |
        | Release sign-off         | Sign off and merge            | human | You sign it off.        | none              |
      When the human opens the Flows view

    Scenario: One of seven stages is drawn whole
      Then the Flows view says "7 stages · 12 steps · 5 gates" of the flow "Hardened change"
      And the drawing of the flow "Hardened change" has these stages, in this order:
        | Threat model             |
        | Design                   |
        | Tests first              |
        | Implement                |
        | Security review          |
        | Performance verification |
        | Release sign-off         |
      And the drawing of the flow "Hardened change" has 12 steps
      And the page does not scroll sideways

    Scenario Outline: The row of the gate "<gate>" says "<where>"
      Then the row of the step "<gate>", of the flow "Hardened change", says "<where>"

      Examples:
        | gate                        | where                |
        | Approve the threat model    | back to Threat model |
        | Review the tests            | back to Design       |
        | Approve the security review | back to Implement    |
        | Sign off and merge          | cannot go back       |

    Scenario: A line names every stage that changes may go back to
      Then the Flows view says "By the gate they are requested at, changes go back to Threat model, Design or Implement" of the flow "Hardened change"
