Feature: Each gate decides where a request for changes sends the work

  A flow names the stage that its work goes back to. A gate may name another, for itself alone.

  The work here follows the flow "Hardened change". It sends work back to its stage "Design". Two
  of its gates name a stage of their own: "Approve the threat model" names "Threat model", and
  "Approve the security review" names "Implement".

  Scenario Outline: From "<gate>" the work goes back to "<stage>": <why>
    Given work on the flow "Hardened change" that waits at the gate "<gate>"
    When the human asks for changes with the note "Finding 2 is not fixed."
    Then the work is on the step "<step>" of the stage "<stage>", in cycle 2

    Examples:
      | gate                        | stage        | step                   | why                      |
      | Review the tests            | Design       | Write the design note  | the stage the flow names |
      | Approve the security review | Implement    | Implement              | the stage the gate names |
      | Approve the threat model    | Threat model | Draft the threat model | the stage the gate is in |

  Scenario: The steps before the stage that the work returns to stay done
    Given work on the flow "Hardened change" that waits at the gate "Approve the security review"
    When the human asks for changes with the note "Finding 2 is not fixed."
    Then the steps of the work stand like this:
      | step                          | state       |
      | Draft the threat model        | done        |
      | Approve the threat model      | done        |
      | Write the design note         | done        |
      | Approve the design            | done        |
      | Write failing tests           | done        |
      | Review the tests              | done        |
      | Implement                     | working     |
      | Run the security-review agent | not-started |
      | Fix the findings              | not-started |
      | Approve the security review   | not-started |
      | Run the load profile          | not-started |
      | Sign off and merge            | not-started |
