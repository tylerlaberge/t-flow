Feature: An agent may wait for a command of its own

  An agent can leave a command running in the background, such as a long test run, and end its turn. It
  has not stopped then: Claude Code wakes it when the command ends, and it goes on. When Claude Code does
  not, T-Flow says so to the human, since nothing would happen any more.

  Background:
    Given a Claude agent
    And T-Flow told the Claude agent "Run the tests."
    And its turn began

  Rule: An agent that left a command running is still at work

    Scenario: The end of its turn is no news while its command runs
      Given it left "npm test" running in the background
      When its turn ends having read all that it was told
      Then T-Flow is told nothing of its turns

    Scenario: What Claude Code itself runs in the background is nothing that an agent waits for
      Given it left "npm test" running in the background, where Claude Code runs "git" for itself
      And "npm test" ended, and "git" still runs
      When its turn ends having read all that it was told
      Then T-Flow is told this of its turns, and nothing else:
        | it stopped |

    Scenario: It goes on by itself once Claude Code wakes it, and stops as any other
      Given it waits for "npm test"
      And "npm test" ended
      And Claude Code woke it
      When its turn ends
      Then T-Flow is told this of its turns, and nothing else:
        | it went on by itself |
        | it stopped           |

    Scenario: T-Flow can stop one that Claude Code woke, as any other that is at work
      Given it waits for "npm test"
      And "npm test" ended
      And Claude Code woke it
      When T-Flow stops the Claude agent
      Then Claude Code was asked 1 time to end a turn

  Rule: An agent that T-Flow stopped while it waited stays where it is until it is told something

    Scenario: When Claude Code wakes it all the same, its turn is ended again, and is no news
      Given it waits for "npm test"
      And T-Flow stopped the Claude agent
      And "npm test" ended
      And Claude Code woke it
      When its turn ends
      Then Claude Code was asked 1 time to end a turn
      And T-Flow is told nothing of its turns

    Scenario: Once it was told something, it may go on by itself again
      Given T-Flow stopped the Claude agent
      And its turn ended having read all that it was told
      And T-Flow told the Claude agent "Carry on."
      And its turn ended having read all that it was told
      When Claude Code wakes it
      Then T-Flow is told this of its turns, and nothing else:
        | it stopped           |
        | it went on by itself |

  Rule: The human is told that an agent stopped when nobody wakes it

    Scenario Outline: While its command still runs: <what>
      Given it waits for "npm test"
      When <minutes> minutes pass with no word of the Claude agent
      Then T-Flow was told <times> times that the Claude agent stopped

      Examples:
        | what                                    | minutes | times |
        | nothing is said for almost half an hour | 29      | 0     |
        | after half an hour it has stopped       | 30      | 1     |

    Scenario Outline: Once its command has ended: <what>
      Given it waits for "npm test"
      And "npm test" ended
      When <seconds> seconds pass with no word of the Claude agent
      Then T-Flow was told <times> times that the Claude agent stopped

      Examples:
        | what                                 | seconds | times |
        | Claude Code gets a moment to wake it | 9       | 0     |
        | after ten seconds it has stopped     | 10      | 1     |

    Scenario: One that Claude Code woke is at work, however long that takes
      Given it waits for "npm test"
      And "npm test" ended
      And Claude Code woke it
      When 60 minutes pass with no word of the Claude agent
      Then T-Flow is told this of its turns, and nothing else:
        | it went on by itself |

    Scenario: One whose turn still runs is at work too, whatever of its own has ended
      Given it left "npm test" running in the background
      And "npm test" ended
      When 60 minutes pass with no word of the Claude agent
      Then T-Flow is told nothing of its turns
