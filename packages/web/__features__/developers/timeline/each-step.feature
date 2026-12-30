Feature: The timeline has a mark for each step of the flow

  It says the step, who does it, and how far it is. In the words below "{time}" stands for a time that
  passed, such as 12s.

  Scenario: A finished step says how long it took, and the current one how long it has run
    Given work that waits at the gate "Review the tests"
    When the human opens the board
    Then the timeline of the row "Rate-limit the events API per API key" has these steps, and no other:
      | Write the plan. Agent. Done in {time}.         |
      | Approve the plan. You. Approved after {time}.  |
      | Write the tests first. Agent. Done in {time}.  |
      | Review the tests. You. Waiting on you {time}.  |
      | Implement. Agent. Not started.                 |
      | Run the code-review agent. Agent. Not started. |
      | Approve the code. You. Not started.            |
      | Merge. You. Not started.                       |

  Rule: It is drawn from the flow, whatever that is like

    Scenario: A flow of three stages, one of which has two steps
      Given work on the flow "Quick fix" whose agent is on the step "Make the fix"
      When the human opens the board
      Then the timeline of the row "Rate-limit the events API per API key" says "Quick fix flow: stage 1 of 3, Fix. Agent working: Make the fix."
      And the timeline of the row "Rate-limit the events API per API key" has these steps, and no other:
        | Make the fix. Agent. Working {time}. |
        | Run the checks. Agent. Not started.  |
        | Look it over. You. Not started.      |
        | Merge. You. Not started.             |

    Scenario: A flow of seven stages, one of which has two steps of the agent's
      Given work on the flow "Hardened change" whose agent is on the step "Fix the findings"
      When the human opens the board
      Then the timeline of the row "Rate-limit the events API per API key" says "Hardened change flow: stage 5 of 7, Security review. Agent working: Fix the findings."
      And the timeline of the row "Rate-limit the events API per API key" has these steps, and no other:
        | Draft the threat model. Agent. Done in {time}.        |
        | Approve the threat model. You. Approved after {time}. |
        | Write the design note. Agent. Done in {time}.         |
        | Approve the design. You. Approved after {time}.       |
        | Write failing tests. Agent. Done in {time}.           |
        | Review the tests. You. Approved after {time}.         |
        | Implement. Agent. Done in {time}.                     |
        | Run the security-review agent. Agent. Done in {time}. |
        | Fix the findings. Agent. Working {time}.              |
        | Approve the security review. You. Not started.        |
        | Run the load profile. Agent. Not started.             |
        | Sign off and merge. You. Not started.                 |

    Scenario: The current stage is named in full, however little room there is
      Given work on the flow "Hardened change" whose agent is on the step "Run the load profile"
      When the human opens the board
      Then the timeline of the row "Rate-limit the events API per API key" shows the whole name of the stage "Performance verification"

    Scenario: Seven stages fit on the board of a window that is 1440 wide
      Given a window that is 1440 wide and 900 high
      And work on the flow "Hardened change" whose agent is on the step "Draft the threat model"
      When the human opens the board
      Then the timeline of the row "Rate-limit the events API per API key" says "Hardened change flow: stage 1 of 7, Threat model. Agent working: Draft the threat model."
      And the page does not scroll sideways

  Rule: Once the human has asked for changes, it says from where to where the work went back

    Scenario: A mark under the steps says so, and so does the gate
      Given work that waits at the gate "Approve the code"
      And the human asked for changes with the note "Replays must keep their key."
      When the human opens the board
      Then the row "Rate-limit the events API per API key" has the mark "Sent back from Approve the code to Plan, in cycle 1."
      And the timeline of the row "Rate-limit the events API per API key" has the step "Write the plan. Agent. Working {time}."
      And the timeline of the row "Rate-limit the events API per API key" has the step "Approve the code. You. Not started. Changes requested in cycle 1."

    Scenario: Work that was never sent back has no such mark
      Given work that waits at the gate "Approve the code"
      When the human opens the board
      Then the row "Rate-limit the events API per API key" has no mark of having been sent back
