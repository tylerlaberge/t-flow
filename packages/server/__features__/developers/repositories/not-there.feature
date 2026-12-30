Feature: The work of a repository that is not there stays on the board, and leaves the rest alone

  The folder of a repository may be deleted, or moved, or on a disk that is not plugged in. Its work is the
  human's all the same, and can be read. Nothing can be done with it, since there is nowhere to do it.

  Here quietloop/switchyard goes away, and quietloop/ledger is the repository that stays.

  Rule: Its work can be read, and nothing else

    Background:
      Given quietloop/ledger is on the board too

    Scenario: All of it is there to read: what was said, what was handed over, and its files
      Given work whose agent is on the step "Implement"
      And its agent said "Implementing against the approved tests."
      And the human attached the file "vitest-dlq.log"
      And the human has read the history and the handoffs of the work
      When T-Flow is stopped, quietloop/switchyard is deleted, and T-Flow is started in quietloop/ledger
      Then the work is called "Rate-limit the events API per API key"
      And the work is of the repository "switchyard"
      And the session of the work says just what it said before
      And its history and its handoffs are all just as they had read them
      And the file "vitest-dlq.log" of the work can still be fetched

    Scenario: T-Flow says that the repository is not there, and where it was
      Given an agent at work on "Rate-limit the events API"
      When T-Flow is stopped, quietloop/switchyard is deleted, and T-Flow is started in quietloop/ledger
      Then these repositories are on the board, in this order:
        | id         | name                 | folder     | how it stands |
        | switchyard | quietloop/switchyard | switchyard | not there     |
        | ledger     | quietloop/ledger     | ledger     | ready         |

    Scenario: It is not taken up, and whatever is asked of it is refused
      Given an agent at work on "Bump Node to 22"
      And work "Rate-limit the events API" that waits at the gate "Approve the plan"
      When T-Flow is stopped, quietloop/switchyard is deleted, and T-Flow is started in quietloop/ledger
      Then no work says that it was taken up again
      When each of these is asked of T-Flow:
        | of the work               | to                      |
        | Rate-limit the events API | approve it              |
        | Rate-limit the events API | ask for changes         |
        | Bump Node to 22           | tell its agent "Go on." |
        | Bump Node to 22           | pause it                |
        | Bump Node to 22           | interrupt its agent     |
        | Bump Node to 22           | attach the file         |
      Then each is refused with status 409 and the code "repository_not_there"
      And the board and every session are as they were before
      And the agent of "Bump Node to 22" was told 1 thing in all

    Scenario: It takes no new work either, and says where it should be
      Given an agent at work on "Rate-limit the events API"
      And T-Flow was stopped, quietloop/switchyard was deleted, and T-Flow was started in quietloop/ledger
      When the human adds the work "Write a greeting" in "switchyard", and names no flow
      Then the request is refused with status 409 and the code "repository_not_there"
      And the refusal says this, where {folder} is where quietloop/switchyard was:
        """
        The repository quietloop/switchyard is not at {folder} now, so nothing can be done in it.
        """
      And the board has this work, in this order:
        | Rate-limit the events API |

    Scenario: It can still be taken off the board, and its files go with it
      Given an agent at work on "Rate-limit the events API"
      And the human attached the file "vitest-dlq.log"
      And T-Flow was stopped, quietloop/switchyard was deleted, and T-Flow was started in quietloop/ledger
      When the human discards the work
      Then there is no work on the board
      And T-Flow does not have the file "vitest-dlq.log" any more

  Rule: The rest of the board does not notice

    Scenario: What is not there holds no place among the agents, and waits for nobody
      Given there is room for 1 agent at once
      And an agent at work on "Rate-limit the events API"
      And work "Round half to even in the trial balance" in quietloop/ledger, which waits in the queue
      When T-Flow is stopped, quietloop/switchyard is deleted, and T-Flow is started in quietloop/ledger
      Then the work "Round half to even in the trial balance" is now working
      And the agent of "Round half to even in the trial balance" goes on
      And 1 of 1 agent runs, and 0 pieces of work wait in the queue
      And the work "Rate-limit the events API" needs nothing of the human
      And T-Flow says that no work waits for the human

    Scenario: A gate of it does not count among what needs the human
      Given quietloop/ledger is on the board too
      And work that waits at the gate "Approve the plan"
      When T-Flow is stopped, quietloop/switchyard is deleted, and T-Flow is started in quietloop/ledger
      Then the work still waits at the gate "Approve the plan", in cycle 1
      And it needs nothing of the human
      And T-Flow says that no work waits for the human

    Scenario: One that is deleted while T-Flow runs takes nothing down, though T-Flow was started in it
      Given work "Rate-limit the events API" that waits at the gate "Approve the plan"
      And work "Round half to even in the trial balance" in quietloop/ledger, which waits at the gate "Approve the plan"
      And the folder of quietloop/switchyard was deleted
      When the human approves the work "Rate-limit the events API"
      Then the request is refused with status 409 and the code "repository_not_there"
      When the human approves the work "Round half to even in the trial balance"
      Then the work "Round half to even in the trial balance" is now working
      And the agent of "Round half to even in the trial balance" goes on
      When the human adds the work "Drop the unused currency table" in "ledger", and names no flow
      Then the README of quietloop/ledger is in its worktree
      And the work "Rate-limit the events API" is now waiting
      And T-Flow still runs

  Rule: One that is there again is taken up, and is still trusted

    Scenario: A disk is plugged in again before the next "t-flow start", wherever that is typed
      Given quietloop/ledger is on the board too
      And an agent at work on "Rate-limit the events API"
      When T-Flow is stopped, the folder "switchyard" is moved to "unplugged", and T-Flow is started in quietloop/ledger
      Then these repositories are on the board, in this order:
        | id         | name                 | folder     | how it stands |
        | switchyard | quietloop/switchyard | switchyard | not there     |
        | ledger     | quietloop/ledger     | ledger     | ready         |
      And no work says that it was taken up again
      Given the folder "unplugged" was moved back to "switchyard"
      When the human types "t-flow start --no-open" in quietloop/ledger, which T-Flow knows
      Then these repositories are on the board, in this order:
        | id         | name                 | folder     | how it stands |
        | switchyard | quietloop/switchyard | switchyard | ready         |
        | ledger     | quietloop/ledger     | ledger     | ready         |
      And its agent is working
      And the work says that it was taken up again after a restart
