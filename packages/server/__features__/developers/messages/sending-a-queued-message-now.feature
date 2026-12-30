Feature: The human can have a queued message read now

  A message waits while the agent is in the middle of a call of its own. A human who does not want to wait for
  that has the call stopped, as when they interrupt the agent, and the agent goes on with what they wrote.

  Rule: The command that the agent runs is stopped, and it reads what waited

    Background:
      Given work whose agent is on the step "Implement"

    Scenario: The command is cut off, and the agent goes on with the message on the same step
      Given its agent started the tool call "Bash pnpm vitest run"
      And the human wrote "Run only the replay tests." to the agent, which cannot read it yet
      When the human sends the message "Run only the replay tests." now
      Then that message was read at once
      And its agent has read these messages of the human:
        | Run only the replay tests. |
      And no message waits to be read
      And the session has one line for that call, which says:
        | call  | Bash pnpm vitest run |
        | state | interrupted          |
      And the work is on the step "Implement" of the stage "Develop", in cycle 1
      And its agent is working
      And its agent goes on

    Scenario: In the session the message follows the command, with no word of an interruption between them
      Given its agent started the tool call "Bash pnpm vitest run"
      And the human wrote "Run only the replay tests." to the agent, which cannot read it yet
      When the human sends the message "Run only the replay tests." now
      Then the session ends with these lines:
        | what                       | words                      |
        | the agent made a tool call | Bash pnpm vitest run       |
        | the human wrote            | Run only the replay tests. |

    Scenario: Every message that waits goes in with it, in the order in which they were written
      Given its agent started the tool call "Bash pnpm vitest run"
      And the human wrote "Run only the replay tests." to the agent, which cannot read it yet
      And the human wrote "Cap a replay at 500 deliveries." to the agent, which cannot read it yet
      And the human wrote "And answer 422 above that." to the agent, which cannot read it yet
      When the human sends the message "Cap a replay at 500 deliveries." now
      Then its agent has read these messages of the human:
        | Run only the replay tests.      |
        | Cap a replay at 500 deliveries. |
        | And answer 422 above that.      |
      And no message waits to be read

    Scenario: A subagent in the background is stopped with the command
      Given its agent started the subagent "Agent code-reviewer · Review the diff", which goes on in the background
      And that subagent started the tool call "Bash pnpm lint"
      And its agent started the tool call "Bash pnpm vitest run"
      And the human wrote "Run only the replay tests." to the agent, which cannot read it yet
      When the human sends the message "Run only the replay tests." now
      Then the tool calls of the session stand like this:
        | call                                  | state       |
        | Agent code-reviewer · Review the diff | done        |
        | Bash pnpm lint                        | interrupted |
        | Bash pnpm vitest run                  | interrupted |

    Scenario: A subagent that the agent waits for is stopped with all that it was doing
      Given its agent started the tool call "Agent code-reviewer · Review the diff"
      And the call "Bash pnpm lint" was started inside of "Agent code-reviewer · Review the diff"
      And the human wrote "Leave the review for later." to the agent, which cannot read it yet
      When the human sends the message "Leave the review for later." now
      Then its agent has read these messages of the human:
        | Leave the review for later. |
      And the tool calls of the session stand like this:
        | call                                  | state       |
        | Agent code-reviewer · Review the diff | interrupted |
        | Bash pnpm lint                        | interrupted |

    Scenario: What is told of the stopped command later changes nothing
      Given its agent started the tool call "Bash pnpm vitest run"
      And the human wrote "Run only the replay tests." to the agent, which cannot read it yet
      And the human sends the message "Run only the replay tests." now
      When that tool call ends with the result "exit 137"
      Then the session has one line for that call, which says:
        | call  | Bash pnpm vitest run |
        | state | interrupted          |
      And its agent goes on

  Rule: So it is at a gate, while the agent answers the human

    Scenario: The gate stays open, and the agent reads the next question
      Given work that waits at the gate "Approve the plan"
      And the human wrote "Why Redis and not an in-memory bucket?" to the agent, which read it
      And its agent started the tool call "Bash rg bucket src"
      And the human wrote "Never mind. How long does a key live?" to the agent, which cannot read it yet
      When the human sends the message "Never mind. How long does a key live?" now
      Then its agent has read these messages of the human:
        | Why Redis and not an in-memory bucket? |
        | Never mind. How long does a key live?  |
      And the session has one line for that call, which says:
        | call  | Bash rg bucket src |
        | state | interrupted        |
      And the work still waits at the gate "Approve the plan", in cycle 1
      And its agent goes on

  Rule: Where the agent runs no command of its own, nothing is stopped

    Scenario: A message that waits all the same goes in, and a subagent in the background goes on
      Given work whose agent is on the step "Implement"
      And its agent started the subagent "Agent code-reviewer · Review the diff", which goes on in the background
      And that subagent started the tool call "Bash pnpm lint"
      And the message "Run only the replay tests." waits, though nothing keeps the agent from it
      When the human sends the message "Run only the replay tests." now
      Then that message was read at once
      And its agent has read these messages of the human:
        | Run only the replay tests. |
      And no message waits to be read
      And the tool calls of the session stand like this:
        | call                                  | state   |
        | Agent code-reviewer · Review the diff | done    |
        | Bash pnpm lint                        | running |

  Rule: It is refused where there is nothing to send, and then nothing is stopped

    Scenario: A message that the agent has read already
      Given work whose agent is on the step "Implement"
      And the human wrote "Run only the replay tests." to the agent, which read it
      And its agent started the tool call "Bash pnpm vitest run src/replay"
      When the human sends the message "Run only the replay tests." now
      Then the request is refused with status 409 and the code "already_delivered"
      And the session has one line for that call, which says:
        | call  | Bash pnpm vitest run src/replay |
        | state | running                         |
      And its agent goes on

    Scenario: A message that never was
      Given work whose agent is on the step "Implement"
      And its agent started the tool call "Bash pnpm vitest run"
      When the human sends a message now that they never wrote
      Then the request is refused with status 404 and the code "not_found", and says 'There is no message "no-such-message".'
      And the session has one line for that call, which says:
        | call  | Bash pnpm vitest run |
        | state | running              |

    Scenario: A message to work that does not exist
      When the human sends a message now to work that does not exist
      Then the request is refused with status 404 and the code "not_found", and says 'There is no work "no-such-work".'

  Rule: It is refused where no agent is at work to read it, and the message goes on waiting

    There the human has Resume, Start now or Retry, and the agent reads the message when it is set going.

    Scenario: Work that is paused
      Given work whose agent is on the step "Implement"
      And that agent is paused
      And the human wrote "Run only the replay tests." to the agent, which cannot read it yet
      When the human sends the message "Run only the replay tests." now
      Then the request is refused with status 409 and the code "not_running"
      And the message "Run only the replay tests." waits to be read
      And the work is now paused

    Scenario: Work that waits in the queue
      Given there is room for 1 agent at once
      And an agent at work on "Rate-limit the events API per API key"
      And work "CSV export for the delivery log" that waits in the queue
      And the human wrote "Stream it: the log can be millions of rows." to the agent, which cannot read it yet
      When the human sends the message "Stream it: the log can be millions of rows." now
      Then the request is refused with status 409 and the code "not_running"
      And the message "Stream it: the log can be millions of rows." waits to be read
      And the work is now queued

    Scenario: Work whose command was cut off when T-Flow ended
      Given work whose agent is on the step "Implement"
      And that agent is running the command "docker build -t switchyard:dev ."
      And the human wrote "Use the cache." to the agent, which cannot read it yet
      And T-Flow was killed, and started again
      When the human sends the message "Use the cache." now
      Then the request is refused with status 409 and the code "not_running"
      And the message "Use the cache." waits to be read
      And the work is now interrupted

    Scenario: Work that failed
      Given work "Rate-limit the events API per API key" whose agent failed with "API error 529: overloaded."
      And the human wrote "Try again with the smaller model." to the agent, which cannot read it yet
      When the human sends the message "Try again with the smaller model." now
      Then the request is refused with status 409 and the code "not_running"
      And the message "Try again with the smaller model." waits to be read
      And the work is now failed
