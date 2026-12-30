Feature: The app takes T-Flow's answer to a repository that the human adds

  Here the app runs by itself, in no browser and with no T-Flow behind it but what the scenario says. A repository
  goes by its folder, which is in "/code".

  Rule: T-Flow is asked to add the folder as the human means it

    Background:
      Given an app by itself, with these repositories on the board:
        | folder     | standing |
        | switchyard | ready    |
      And that app is opened at "/"

    Scenario: The space around it is left out
      Given asked by that app to add a repository, T-Flow will answer with "ledger", which is "ready"
      When the human adds the folder " /code/ledger " in that app
      Then that app has sent this to T-Flow, and nothing else: add the repository in "/code/ledger"

    Scenario: Nothing is sent while there is no folder in the box
      When the human adds the folder "  " in that app
      Then that app has sent nothing to T-Flow
      And that app still asks for the folder

  Rule: What came of adding it is read before anything else

    An earlier version of T-Flow kept a board in each repository. Such a board is moved when its repository is
    added, and the human is told.

    Background:
      Given an app by itself, with these repositories on the board:
        | folder     | standing |
        | switchyard | ready    |
      And that app is opened at "/"
      And the Add work form of that app is open
      And asked by that app to add a repository, T-Flow will answer with "ledger", which is "ready"

    Scenario: The work goes to the repository once the human has read what T-Flow says of it
      Given T-Flow will say with that answer "Moved the board of this repository from .git/t-flow to ~/.t-flow: 3 pieces of work."
      When the human adds the folder "/code/ledger" in that app
      Then in place of the folder that app says "Moved the board of this repository from .git/t-flow to ~/.t-flow: 3 pieces of work."
      And the work in that form goes to "switchyard"
      When the human shuts what that app says
      Then that app does not ask for a folder any more
      And the work in that form goes to "ledger"

    Scenario: That no flow is for the repository is not told there: the form says so itself
      Given T-Flow will say with that answer "No flow is for this repository yet: add one on the Flows page of the app.", which it counts as lacking
      When the human adds the folder "/code/ledger" in that app
      Then that app does not ask for a folder any more
      And the work in that form goes to "ledger"

  Rule: An answer that comes after the human has left changes nothing in the form

    Scenario: The repository is on the board all the same
      Given an app by itself, with these repositories on the board:
        | folder     | standing |
        | switchyard | ready    |
      And that app is opened at "/"
      And the Add work form of that app is open
      And asked by that app to add a repository, T-Flow will take its time
      And the human adds the folder "/code/ledger" in that app
      And the human shuts the question for the folder in that app
      When T-Flow answers that app with "ledger", which is "ready"
      Then that app has these repositories on the board:
        | switchyard |
        | ledger     |
      And the work in that form goes to "switchyard"
      And another folder can be added in that app

  Rule: The work that is being written goes to the repository that was added, once the human trusts it

    Scenario: It does so where the repository turns out to be one of the board that has come back
      Given an app by itself, with these repositories on the board:
        | folder     | standing  |
        | switchyard | ready     |
        | ledger     | not there |
      And that app is opened at "/"
      And the Add work form of that app is open
      And asked by that app to add a repository, T-Flow will answer with "ledger-2", which is "not trusted"
      And the human adds the folder "/code/ledger-2" in that app
      And that app asks whether the human trusts the repository in "ledger-2"
      When T-Flow tells that app that "ledger" is in the folder of "ledger-2" now, and "ledger-2" on the board no more
      Then that app does not ask whether the human trusts a repository
      And the work in that form goes to "ledger"

    Scenario: It stays picked: the work goes nowhere when it is gone, and not back to where it was
      Given an app by itself, with these repositories on the board:
        | folder     | standing |
        | switchyard | ready    |
      And that app is opened at "/"
      And the Add work form of that app is open
      And in that form the human wrote "Round half to even"
      And asked by that app to add a repository, T-Flow will answer with "ledger", which is "not trusted"
      And the human adds the folder "/code/ledger" in that app
      When T-Flow tells that app that "ledger" is "ready" now
      Then the work in that form goes to "ledger"
      And it can be started from that form
      When T-Flow tells that app that "ledger" is "not there" now
      Then the work in that form goes nowhere
      And it cannot be started from that form

    Scenario: After "Not now" it is waited for no more, though the human trusts it elsewhere meanwhile
      Given an app by itself, with these repositories on the board:
        | folder     | standing |
        | switchyard | ready    |
      And that app is opened at "/"
      And the Add work form of that app is open
      And asked by that app to add a repository, T-Flow will answer with "ledger", which is "not trusted"
      And the human adds the folder "/code/ledger" in that app
      And that app asks whether the human trusts the repository in "ledger"
      When the human leaves that question for later
      Then the work in that form goes to "switchyard"
      When T-Flow tells that app that "ledger" is "ready" now
      Then the work in that form goes to "switchyard"
