Feature: The app is told of every change as it happens

  The app keeps one stream open to the server, and hears there of all that changes. Nothing in it asks
  again and again.

  Rule: It is told of the work, each time with the whole of it

    Scenario: New work is told whole, as soon as it is added
      Given the app listens to what changes
      When the human adds work described as "Rate-limit the events API per API key"
      Then the app is told this of the work:
        | title | Rate-limit the events API per API key |
        | state | working                               |
        | step  | Write the plan                        |
      And the app has the whole work as it now stands

    Scenario: Work whose state changes is told as it now stands
      Given work whose agent is on the step "Write the plan"
      And the app listens to what changes
      When its agent hands over this:
        | title | Plan written          |
        | brief | Token bucket in Redis |
      Then the app is told this of the work:
        | state            | waiting               |
        | needs the human  | yes                   |
        | step             | Approve the plan      |
        | happens now      | Token bucket in Redis |
        | handoff to judge | Plan written          |
      And the app has the whole work as it now stands

    Scenario: Work that the human discards is told to be gone
      Given work whose agent is on the step "Write the plan"
      And the app listens to what changes
      When the human discards the work
      Then the app is told that the work is gone

  Rule: It is told of each line of a session

    Scenario: A new line is told as it is written
      Given work whose agent is on the step "Write the plan"
      And the app listens to what changes
      When its agent says "There is no limiter anywhere in the API today."
      Then the app is told that the agent said this, and nothing else:
        | There is no limiter anywhere in the API today. |

    Scenario: A tool call is told when it starts, and again, in the same line, when it ends
      Given work whose agent is on the step "Write the plan"
      And the app listens to what changes
      When its agent makes the tool call "Bash pnpm vitest run"
      Then the app is told of that call first as "running" and then as "done", in one and the same line

    Scenario: A message that is queued is told to wait
      Given work whose agent is on the step "Write the plan"
      And its agent started the tool call "Bash pnpm vitest run"
      And the app listens to what changes
      When the human writes "Per API key, not per workspace." to the agent
      Then the app is told that the message "Per API key, not per workspace." waits to be read

    Scenario: Once the agent reads that message, it waits no more
      Given work whose agent is on the step "Write the plan"
      And its agent started the tool call "Bash pnpm vitest run"
      And the human wrote "Per API key, not per workspace." to the agent, which cannot read it yet
      And the app listens to what changes
      When that tool call ends
      Then the app is told that the agent read "Per API key, not per workspace.", and that no message waits any more

  Rule: It is told of what the frame around every view shows

    Scenario: It is told how much work needs the human, and how many agents run
      Given work whose agent is on the step "Write the plan"
      And the app listens to what changes
      When its agent hands over "Plan written"
      Then the app is told that 1 piece of work needs the human, that 0 of 4 agents run and that none is queued

    Scenario: It is told the flows when their file is saved
      Given the app listens to what changes
      When the human saves the flows file like this:
        """
        flows:
          spike:
            name: Spike
            stages:
              - name: Try
                steps:
                  - by: agent
                    name: Try it
                    guidance: Find out whether it can work.
                  - by: human
                    name: Look at it
                    guidance: You judge what was found.
        """
      Then the app is told that nothing is wrong with the flows file "~/.t-flow/flows.yaml", and of these flows:
        | spike |

  Rule: An app that lost the link gets what it missed

    Scenario: It says what it heard last, and is told all that came after that, in order
      Given work whose agent is on the step "Write the plan"
      And the app listens to what changes
      And its agent said "One."
      And the app lost the link, right after it heard "One."
      And its agent said "Two."
      And its agent said "Three."
      When the app listens again, and says what it heard last
      Then the app is told that the agent said this, and nothing else:
        | Two.   |
        | Three. |

    Scenario: An app that names nothing it heard is told only what happens from then on
      Given work whose agent is on the step "Write the plan"
      And its agent said "Before."
      And the app listens to what changes
      When its agent says "After."
      Then the app is told that the agent said this, and nothing else:
        | After. |
