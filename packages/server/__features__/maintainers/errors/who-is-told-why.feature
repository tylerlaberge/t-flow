Feature: Only an answer to who showed T-Flow's key says why T-Flow failed

  A heavy command asks for its turn from the shell of an agent, with a key of its own. What went wrong in T-Flow
  is for the human, and not for an agent. Here each address fails with "the disk is full".

  Scenario: Who showed the key is told the cause, and the details
    When a caller who shows the key asks for what fails
    Then the answer is 500, "internal_error", and says "T-Flow failed to do this: the disk is full"
    And the answer has the details of "the disk is full"
    And the log is told once that "T-Flow failed to answer a request.", for the error "the disk is full"

  Scenario: Who showed the key of a heavy command is told where the human finds it
    When a heavy command asks for what fails
    Then the answer is 500, "internal_error", and says "T-Flow failed to do this. The app says why, under Errors."
    And the answer has no details, and "the disk is full" is nowhere in it
    And the log is told once that "T-Flow failed to answer a request.", for the error "the disk is full"
