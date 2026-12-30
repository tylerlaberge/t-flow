Feature: However much work comes together, no more agents run than there may be

  Work that an agent was on may come from several places at once: from boards that each repository kept itself
  before there was one, from a repository whose disk is plugged in again, or from one that the human trusts only
  now. Who finds no place queues, and goes on in its turn with what it had. A question stays in front of the
  human meanwhile.

  Rule: Boards of an earlier version that arrive with more agents than there may be

    Work for agents is work that is working, asking or queued. Both boards have other work too.

    Background:
      Given there is room for 1 agent at once
      And an earlier version of T-Flow kept a board in quietloop/switchyard, with this work for agents:
        | work                                        | state   |
        | CSV export for the delivery log             | working |
        | Move signing secrets to envelope encryption | asking  |
        | Retry webhook deliveries with backoff       | queued  |

    Scenario: One agent runs at any moment, and the others go on in the order in which they came to the queue
      Given an earlier version of T-Flow kept a board in quietloop/ledger, with this work for agents:
        | work                                    | state   |
        | Round half to even in the trial balance | working |
      And T-Flow runs
      And the app listens to what changes
      When the human types "t-flow start --no-open" in quietloop/ledger
      Then the work for agents stands like this:
        | work                                        | state  |
        | Round half to even in the trial balance     | queued |
        | CSV export for the delivery log             | queued |
        | Move signing secrets to envelope encryption | asking |
        | Retry webhook deliveries with backoff       | queued |
      When each agent that has a place gets its answer or hands over, until none has one
      Then these agents had a place, one after the other:
        | Move signing secrets to envelope encryption |
        | Retry webhook deliveries with backoff       |
        | CSV export for the delivery log             |
        | Round half to even in the trial balance     |
      And at no moment did more than 1 agent run

    Scenario: The session says that T-Flow restarted, and the agent is told so when its turn comes
      Given T-Flow runs
      Then the work "CSV export for the delivery log" is on the step that it was on, waits in the queue, and says that it was taken up again
      And the session of "CSV export for the delivery log" says all that it said in that version, and then only that the server restarted
      When the human starts the work "CSV export for the delivery log" now
      Then the last thing the agent of "CSV export for the delivery log" was told contains "restarted"

  Rule: A repository that is there again, when the agents of others run by now

    Scenario: Its agents queue, and go on as places come free
      Given there is room for 2 agents at once
      And an agent at work on "Round half to even in the trial balance" in quietloop/ledger
      And an agent at work on "Drop the unused currency table" in quietloop/ledger
      And T-Flow was stopped, the folder of quietloop/ledger was moved away, and T-Flow was started
      And an agent at work on "Bump Node to 22"
      And an agent at work on "CSV export for the delivery log"
      And the app listens to what changes
      When the folder of quietloop/ledger is back, and the human types "t-flow start --no-open" in quietloop/switchyard
      Then all work stands like this:
        | work                                    | state   |
        | Round half to even in the trial balance | queued  |
        | Drop the unused currency table          | queued  |
        | Bump Node to 22                         | working |
        | CSV export for the delivery log         | working |
      When the agent of "Bump Node to 22" hands over "Plan written"
      Then all work stands like this:
        | work                                    | state   |
        | Round half to even in the trial balance | working |
        | Drop the unused currency table          | queued  |
        | Bump Node to 22                         | waiting |
        | CSV export for the delivery log         | working |
      And the last thing the agent of "Round half to even in the trial balance" was told contains "restarted"
      And at no moment did more than 2 agents run

  Rule: A repository that the human trusts only now, whose board has an agent at work

    Scenario: Its agent queues while another has the place
      Given there is room for 1 agent at once
      And an agent at work on "Bump Node to 22"
      And quietloop/ledger is on the board too, with the work of a version of T-Flow that did not ask
      When the human trusts "quietloop/ledger"
      Then all work stands like this:
        | work                                    | state   |
        | Round half to even in the trial balance | queued  |
        | Drop the unused currency table          | done    |
        | Close November                          | waiting |
        | Bump Node to 22                         | working |

  Rule: More questions than there may be agents

    Background:
      Given there is room for 1 agent at once
      And an agent at work on "Round half to even in the trial balance" in quietloop/ledger
      And that agent asks "Per key or per workspace?", to be answered with "Per key" or "Per workspace"
      And T-Flow was stopped, the folder of quietloop/ledger was moved away, and T-Flow was started
      And an agent at work on "Bump Node to 22"
      And that agent asks "Per key or per workspace?", to be answered with "Per key" or "Per workspace"
      And the folder of quietloop/ledger was back, and the human typed "t-flow start --no-open" in quietloop/switchyard

    Scenario: All of them stay in front of the human
      Then all work stands like this:
        | work                                    | state  |
        | Round half to even in the trial balance | asking |
        | Bump Node to 22                         | asking |

    Scenario: Who is answered goes on only once there is a place for it, and takes no second answer meanwhile
      When the human answers "Per key" to the agent of "Round half to even in the trial balance"
      Then the work "Round half to even in the trial balance" is now queued
      And the work "Round half to even in the trial balance" needs nothing of the human
      And the agent of "Round half to even in the trial balance" cannot do anything yet
      When the human answers "Per workspace" to the agent of "Round half to even in the trial balance"
      Then the request is refused with status 409 and the code "no_question"
      When the human answers "Per key" to the agent of "Bump Node to 22"
      Then the work "Bump Node to 22" is now working
      When the agent of "Bump Node to 22" hands over "Done with that"
      Then the work "Round half to even in the trial balance" is now working
      And the agent of "Round half to even in the trial balance" goes on
