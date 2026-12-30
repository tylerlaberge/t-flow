Feature: A repository that is not trusted leaves the others on the board alone

  There is one board for every repository. The human is asked about each by itself, and those they trust go
  on meanwhile.

  Rule: One that T-Flow never worked in

    Background:
      Given quietloop/ledger is on the board too, and not trusted yet

    Scenario: Nothing starts in it
      When the human adds the work "Hello" in "ledger", and names no flow
      Then the request is refused with status 403 and the code "not_trusted"
      And quietloop/ledger is not trusted
      And quietloop/ledger has no worktrees

    Scenario: The other takes work as before
      When the human adds the work "Hello" in "switchyard", and names no flow
      Then the work is in "switchyard", on the flow "GitHub issue"
      And its agent is working

  Rule: One that has work, and that the human has moved to another folder since

    They trusted it where it was. T-Flow asks them once more about where it is now.

    Background:
      Given an agent at work on "Round half to even in the trial balance" in quietloop/ledger
      And work "Drop the unused currency table" in quietloop/ledger, on the flow "Quick fix", that was finished
      And work "Close November" in quietloop/ledger that waits at the gate "Approve the plan"
      And the human moved the folder of quietloop/ledger to "moved/ledger", opened T-Flow there, and does not trust it there yet

    Scenario: Its work is shown as it was left, holds no place and waits for nobody
      Then the board shows this work, in this order:
        | work                                    | state   | needs the human |
        | Round half to even in the trial balance | working | no              |
        | Drop the unused currency table          | done    | no              |
        | Close November                          | waiting | no              |
      And 0 of 4 agents run, and 0 pieces of work wait in the queue
      And T-Flow says that no work waits for the human

    Scenario: At a restart only the work of the other is taken up
      Given an agent at work on "Bump Node to 22"
      When T-Flow restarts
      Then "Bump Node to 22" is the only work that says it was taken up again

    Scenario: The human cannot change its work, after a restart either
      Given T-Flow restarted
      When the human approves "Close November", of quietloop/ledger
      Then the request is refused with status 403 and the code "not_trusted"
      And the board shows this work, in this order:
        | work                                    | state   | needs the human |
        | Round half to even in the trial balance | working | no              |
        | Drop the unused currency table          | done    | no              |
        | Close November                          | waiting | no              |

  Rule: Its work is taken up once the human trusts that very one

    Background:
      Given the human does not trust the repository yet
      And an agent at work on "Round half to even in the trial balance" in quietloop/ledger
      And the human moved the folder of quietloop/ledger to "moved/ledger", opened T-Flow there, and does not trust it there yet

    Scenario: To trust the other does not take it up
      When the human trusts "quietloop/switchyard"
      Then no work says that it was taken up again
      And quietloop/ledger is not trusted

    Scenario: To trust it does
      Given the human trusted "quietloop/switchyard"
      When the human trusts "quietloop/ledger"
      Then "Round half to even in the trial balance" is the only work that says it was taken up again
      And both repositories are ready for agents
