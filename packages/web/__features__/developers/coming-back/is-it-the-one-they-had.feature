Feature: The app asks whether a new copy is the repository that the human had

  A repository that was deleted and cloned again is new to T-Flow, which asks whether the human trusts it. Where it may
  be one that they had work in, the question says so, and has two answers: it is that one, or it is another.

  Rule: The question tells what the human has to know, and the board goes by the answer

    quietloop/switchyard was in the folder "switchyard". T-Flow prints an address with the key as it starts, which
    opens the app in the repository that it was started in: in the new copy here.

    Background:
      Given work "Rate-limit the events API" that waits at the gate "Approve the plan"
      And every branch of quietloop/switchyard was pushed
      And the human deleted their copy, cloned it again into "work/switchyard" and started T-Flow there

    Scenario: It says which one this may be, where that was and what waits there, and why the human should be sure
      When the human opens the address with the key
      Then the question says "It may be a new copy of quietloop/switchyard"
      And the question says that the other one was in the folder "switchyard"
      And the question says "1 piece of work is unfinished there."
      And the question says "Say so only if you made this copy yourself"
      And the question says "Anybody can name the same remote."

    Scenario: It has an answer for each case, and no other that gives trust
      When the human opens the address with the key
      Then the question has these buttons, and no other:
        | Not now                           |
        | Trust it as another repository    |
        | Trust it, and go on with its work |

    Scenario: It is the one they had: its work goes on in the new copy
      Given the human opened the address with the key
      When the human presses "Trust it, and go on with its work" in the question
      Then the question of trust is shut
      And "Needs you" has the row "Rate-limit the events API", which says "You"
      And T-Flow has these repositories on the board:
        | repository           | folder          | how it stands |
        | quietloop/switchyard | work/switchyard | ready         |

    Scenario: It is another: the work stays with the one that is gone, on hold
      Given the human opened the address with the key
      When the human presses "Trust it as another repository" in the question
      Then the question of trust is shut
      And "On hold" has the row "Rate-limit the events API", which says "On hold"
      And T-Flow has these repositories on the board:
        | repository           | folder          | how it stands |
        | quietloop/switchyard | switchyard      | not there     |
        | quietloop/switchyard | work/switchyard | ready         |

  Rule: The app reads what T-Flow says of the other one

    Here the app runs by itself, in no browser and with no T-Flow behind it but what the scenario says. A repository
    goes by its folder, which is in "/code".

    Scenario Outline: The unfinished work of the other one is counted: <count>
      Given an app by itself, with these repositories on the board:
        | folder       | standing    |
        | switchyard   | not there   |
        | ledger       | ready       |
        | switchyard-2 | not trusted |
      And in that app, "switchyard-2" may be a new copy of "switchyard", which has this much unfinished work: <count>
      When that app is opened at "/?in=switchyard-2"
      Then that app asks whether the human trusts the repository in "switchyard-2"
      And it says that this may be the one that was in "switchyard", and "<words>"

      Examples:
        | count | words                                  |
        | 0     | No work is unfinished there.           |
        | 1     | 1 piece of work is unfinished there.   |
        | 3     | 3 pieces of work are unfinished there. |

    Scenario Outline: Only the answer that it is the other one names that one to T-Flow: <answer>
      Given an app by itself, with these repositories on the board:
        | folder       | standing    |
        | switchyard   | not there   |
        | ledger       | ready       |
        | switchyard-2 | not trusted |
      And in that app, "switchyard-2" may be a new copy of "switchyard", which has this much unfinished work: 1
      And that app is opened at "/?in=switchyard-2"
      When the human answers in that app "<answer>"
      Then that app has sent this to T-Flow, and nothing else: trust "switchyard-2", <as>

      Examples:
        | answer                            | as                         |
        | Trust it as another repository    | as a repository of its own |
        | Trust it, and go on with its work | as "switchyard"            |

    Scenario: The tab is in the other one from then on, and after it was loaded again
      Given an app by itself, with these repositories on the board:
        | folder       | standing    |
        | switchyard   | not there   |
        | ledger       | ready       |
        | switchyard-2 | not trusted |
      And that app is opened at "/?in=switchyard-2"
      When T-Flow tells that app that "switchyard" is in the folder of "switchyard-2" now, and "switchyard-2" on the board no more
      Then that app is in "switchyard", where the branch "main-of-switchyard" is checked out
      When that app is loaded again
      Then that app is in "switchyard", where the branch "main-of-switchyard" is checked out
