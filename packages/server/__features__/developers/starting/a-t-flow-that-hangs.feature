Feature: "t-flow stop" ends a T-Flow that hangs, and nothing else in its place

  One that hangs has its lock still, and answers nobody. So it cannot say itself which process it is. The note
  that it left says so, but the note proves nothing. The command asks the system whether that process has the lock.

  In what the command prints, {address} stands for where that T-Flow listens, and {process} for the process
  that is noted.

  Scenario: It is ended where the system says that it is the process that is noted
    Given a T-Flow that hangs
    When the human types "t-flow stop"
    Then the command ends with the exit code 0
    And the command prints this of it, and nothing else:
      """
      Stopped T-Flow at {address}
      """
    And the T-Flow that hung has ended

  Scenario: Another program that is noted is left alone, and the human is told how to end it
    Given a T-Flow that hangs, whose note names the process of another program
    When the human types "t-flow stop"
    Then the command ends with the exit code 1
    And the command complains with this of it, and prints nothing else:
      """
      T-Flow at {address} was not stopped. It says that it is process {process}, and T-Flow could not
      make sure of that. If it is, end it yourself:
        kill {process}
      """
    And both that program and the T-Flow that hangs still run
