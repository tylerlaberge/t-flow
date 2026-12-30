Feature: The Add work form shows what the human asked for last, whenever the answers come

  The form asks the server what a link is, and what is so in the repository that the work goes to. An
  answer may take its time, or never come.

  Rule: The server is asked about a link once the typing pauses, and only the last one typed counts

    Scenario: The link is asked about without the space around it
      Given the human typed "https://acme" for the link
      And the human typed " https://acme.atlassian.net/browse/PAY-123 " for the link
      When the typing pauses
      And the server answers about "https://acme.atlassian.net/browse/PAY-123"
      Then the server was asked about these links and no other:
        | https://acme.atlassian.net/browse/PAY-123 |
      And the link is shown as "PAY-123" on "Jira", with the branch "tf/pay-123"

    Scenario: An earlier link is answered after the last one
      Given the human typed "https://acme.atlassian.net/browse/PAY-123" for the link, and paused
      And the human typed "https://acme.atlassian.net/browse/PAY-1234" for the link, and paused
      When the server answers about "https://acme.atlassian.net/browse/PAY-1234"
      And the server answers about "https://acme.atlassian.net/browse/PAY-123"
      Then the link is shown as "PAY-1234" on "Jira", with the branch "tf/pay-1234"

    Scenario: What was wrong with a link is gone as soon as it is typed over
      Given the human typed "https://acme.atlassian.net/browse/PAY-123" for the link, and paused
      And the server could not be reached about "https://acme.atlassian.net/browse/PAY-123"
      And it is said of the link "The server could not be reached."
      When the human types "" for the link
      Then no link and no branch is shown, and nothing is said of the link

  Rule: The work goes by the repository that it goes to now

    Scenario: The server cannot say which branch the work would get there
      Given these repositories on the board:
        | folder     | repository           | standing |
        | switchyard | quietloop/switchyard | ready    |
        | ledger     | quietloop/ledger     | ready    |
      And the server cannot be reached about the issue for work in "ledger"
      When the form is given issue #12 of "quietloop/ledger", with T-Flow opened in "switchyard"
      Then the work goes to "ledger"
      And the work cannot be started: "The server could not be reached."
      And the server was asked about the issue once for "switchyard", then once for "ledger", and no more

    Scenario: The branch and the model that another repository has are answered too late
      Given these repositories on the board:
        | folder     | repository           | standing |
        | switchyard | quietloop/switchyard | ready    |
        | ledger     | quietloop/ledger     | ready    |
        | books      | quietloop/books      | ready    |
      And the server has yet to say what is so in "ledger" and in "books"
      And the form was given issue #12 of "quietloop/ledger", with T-Flow opened in "switchyard"
      And the human picked "ledger" for the work
      And the human picked "books" for the work
      When the server says that "books" is on the branch "main-of-books", with the default model "model-of-books"
      And the server says that "ledger" is on the branch "main-of-ledger", with the default model "model-of-ledger"
      Then the form shows that work starts from "main-of-books", with the default model "model-of-books"
