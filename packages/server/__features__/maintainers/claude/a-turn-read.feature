Feature: What Claude Code tells of a turn is read one message after the other

  This is the turn of a real agent, on a cheap model, as Claude Code told it. The agent was to write a greeting
  into a file. It ran a command that writes the file and prints it. It thought about that. Then it handed its
  step over to T-Flow, and said what it had done.

  Background:
    Given the messages with which Claude Code told of that turn

  Scenario: T-Flow takes this out of it, in this order
    When T-Flow reads them
    Then it takes this out of them, and what the turn spent:
      | what                  | with                                                                                                                                                                                                |
      | the turn began        | the model claude-haiku-5-5                                                                                                                                                                          |
      | the agent made a call | Bash printf 'hello' > hello.txt && cat hello.txt                                                                                                                                                    |
      | the call ended        | exit 0                                                                                                                                                                                              |
      | the agent thought     | The file is written and checked, so the next step is the handover. The system says the step ends only with a hand_over call, so I'll make that call now.                                            |
      | the agent said        | I created `hello.txt` in the working directory with exactly the word `hello` and no trailing newline. I printed the file to confirm its contents, then handed the step over as "hello.txt written". |
      | the turn ended        | no failure, no limit, 0 messages answered                                                                                                                                                           |

  Scenario: The call that hands over is not shown as a call, but T-Flow knows that it was made
    When T-Flow reads them
    Then it knows of 2 calls that the agent made
    And only the call of the tool "Bash" is shown

  Scenario: What a request to the model spent is known before the turn ends
    When T-Flow reads them until the agent has run its command
    Then the turn has not ended
    And a request to the model has read 28416 tokens, and written 21

  Scenario: At the end every token that the model read counts, those that came from a cache too
    Given Claude Code counted 1248 tokens that were read anew, 59085 that came from the cache, and 30901 that were put in it
    When T-Flow reads them
    Then the turn has cost 91234 tokens read, 372 written, and 0.007081850000000001 dollars

  Scenario: Of a turn that failed in the middle of a command, how it ended comes before the end of the command

    Once T-Flow knows that the command is over, it gives the agent what waited for that. The agent would then be
    at work again, and nobody would hear that it had failed.

    Given the turn failed with "API Error: 529 Overloaded" while the command ran
    When T-Flow reads them
    Then it takes this out of them, and what the turn spent:
      | what                  | with                                                     |
      | the turn began        | the model claude-haiku-5-5                               |
      | the agent made a call | Bash printf 'hello' > hello.txt && cat hello.txt         |
      | the turn ended        | API Error: 529 Overloaded, no limit, 0 messages answered |
      | the call was cut off  | Bash printf 'hello' > hello.txt && cat hello.txt         |
