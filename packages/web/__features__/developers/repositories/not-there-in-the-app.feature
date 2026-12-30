Feature: The work of a repository that is not there is on hold

  A repository may be on a disk that is not plugged in, or its folder may be gone. No agent works in it then. Its
  work stays on the board, and goes on once the repository is back.

  Rule: The board says where the repository is missing

    quietloop/ledger is a repository of the human's in the folder "ledger", which was deleted.

    Background:
      Given an agent at work on "Rate-limit the events API"
      And an agent at work on "Round half to even in the trial balance" in quietloop/ledger
      And its agent said "Reading the rounding rules."
      And the folder of quietloop/ledger was deleted, and T-Flow has seen that

    Scenario: Its work alone is on hold
      When the human has the board open, with T-Flow opened in "switchyard"
      Then the board shows under "In flight", from the top:
        | Rate-limit the events API |
      And the board shows under "On hold", from the top:
        | Round half to even in the trial balance |
      And the row "Round half to even in the trial balance" says that its repository is not at the folder "ledger"

    Scenario: Its work can still be read
      Given the human has the board open, with T-Flow opened in "switchyard"
      When the human presses the title of the row "Round half to even in the trial balance"
      Then the heading of the page is "Round half to even in the trial balance"
      And the session shows "Reading the rounding rules."

  Rule: It is on hold from when the repository goes until it is back

    Here the app runs by itself, in no browser and with no T-Flow behind it but what the scenario says. A repository
    goes by its folder.

    Scenario: It goes and comes back while the board is open
      Given an app by itself, with these repositories on the board:
        | folder     | standing | work                      |
        | switchyard | ready    | Rate-limit the events API |
        | ledger     | ready    | Round half to even        |
      And that app is opened at "/?in=switchyard"
      When T-Flow tells that app that "ledger" is "not there" now
      Then the board of that app has these rows, and no other:
        | section   | work                      | whose turn | what it says                          | what can be done |
        | In flight | Rate-limit the events API | Agent      |                                       | message          |
        | On hold   | Round half to even        | On hold    | Its repository is not at /code/ledger | nothing          |
      When T-Flow tells that app that "ledger" is "ready" now
      Then the board of that app has these rows, and no other:
        | section   | work                      | whose turn | what it says | what can be done |
        | In flight | Rate-limit the events API | Agent      |              | message          |
        | In flight | Round half to even        | Agent      |              | message          |

    Scenario: It can be discarded meanwhile, which work in a repository that is not trusted cannot
      Given an app by itself, with these repositories on the board:
        | folder     | standing    | work                      |
        | switchyard | ready       | Rate-limit the events API |
        | ledger     | not there   | Round half to even        |
        | theirs     | not trusted | Close November            |
      When that app is opened at "/"
      Then on the page of each piece of work, that app lets the human do this:
        | work                      | act on it | discard it |
        | Rate-limit the events API | yes       | yes        |
        | Round half to even        | no        | yes        |
        | Close November            | no        | no         |
