Feature: A real agent attaches a file as proof

  Scenario: The work has the file, with the caption that the flow asked for
    Given a real agent at work on "Prove it", by the flow "Proof"
    When the real agent has come to the gate "Check the proof"
    Then the files of the work are:
      | name      | added by  | stage | caption   |
      | proof.txt | the agent | Prove | The proof |
