Feature: The flows that one repository had for itself come along to the human's own

  An earlier version of T-Flow kept flows in each repository. When such a repository is opened, they are
  added to the human's own flows file, each for that repository alone.

  In a name below, \u0020 stands for a space, \u000A for the end of a line, and \u2028 for the one that
  Unicode has besides that.

  Background:
    Given the human's flows file has the flow "Spike" alone, which is for every repository

  Rule: They are for the repository that they are from

    Scenario: They come along whatever their ids are, a number too
      Given the repository "quietloop/ledger" has the flow "Not found" for itself, with the id "404"
      When its flows come along
      Then "Not found" is reported as added, for that repository alone
      And the human's flows file has these flows, in this order:
        | id    | only for         |
        | spike |                  |
        | 404   | quietloop/ledger |

    Scenario Outline: Whatever the repository is called: <what>
      Given a repository that is called "<name>", with the flow "Close the month" for itself
      When its flows come along
      Then "Close the month" is reported as added, for that repository alone
      And "Close the month" is for that repository, and not for "quietloop/switchyard"
      And "Spike" is for both

      Examples:
        | what                              | name                        |
        | as GitHub gives it                | quietloop/ledger            |
        | an owner that begins with "~"     | ~dana/ledger                |
        | a path                            | ../ledger                   |
        | the end of an address             | quietloop/old.git           |
        | that end without an owner         | old.git                     |
        | with a colon                      | my:books                    |
        | with spaces around it             | \u0020my books\u0020        |
        | a number                          | 2048                        |
        | a word that YAML has a use for    | null                        |
        | what YAML reads as more           | [books], or # not           |
        | with a second line, like a flow's | books\u000Arepositories: [] |
        | with a line end of Unicode's      | books\u2028of dana          |

    Scenario: So they are when its name has 360 characters
      Given a repository whose name has 360 characters, with the flow "Close the month" for itself
      When its flows come along
      Then "Close the month" is reported as added, for that repository alone
      And "Close the month" is for that repository, and not for "quietloop/switchyard"

  Rule: What cannot be added keeps nothing from going on

    Scenario: Each flow that cannot be written is reported, and the human's file stays as it was
      Given the repository "quietloop/ledger" has the flows "One", with the id "spike", and "Two" for itself
      And nothing can be written where the human's flows file is
      When its flows come along
      Then these are reported as not added, each since it may not be written there:
        | One (ledger) |
        | Two          |
      And the human's flows file says what it said
