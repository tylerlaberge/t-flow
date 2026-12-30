Feature: A flow that one repository had for itself is for that one alone

  An earlier version of T-Flow kept flows in each repository. Such a flow comes along to the human's own
  flows file, which holds for every repository. It was never meant for the others.

  Scenario: It names its repository from then on, on a line below what it is called
    Given a flow that a repository had for itself:
      """
      flows:
        bug-fix:
          name: Bug fix
          description: Fix it.
          model: haiku
          stages:
            - name: Do
              steps:
                - by: agent
                  name: Do it
                  guidance: Do the work.
      """
    When it comes along from the repository "quietloop/ledger"
    Then it is written as:
      """
      flows:
        bug-fix:
          name: Bug fix
          description: Fix it.
          repositories: [quietloop/ledger]
          model: haiku
          stages:
            - name: Do
              steps:
                - by: agent
                  name: Do it
                  guidance: Do the work.
      """
    And it is for "quietloop/ledger" alone

  Scenario: One that names repositories already stays as it is
    Given a flow that a repository had for itself:
      """
      flows:
        bug-fix:
          name: Bug fix
          model: haiku
          repositories: [books]
          stages:
            - name: Do
              steps:
                - by: agent
                  name: Do it
                  guidance: Do the work.
      """
    When it comes along from the repository "quietloop/ledger"
    Then it is the same flow as before
    And it is for "books" alone

  Scenario: It is not taken for the same flow for every repository
    Given a flow that a repository had for itself:
      """
      flows:
        bug-fix:
          name: Bug fix
          stages:
            - name: Do
              steps:
                - by: agent
                  name: Do it
                  guidance: Do the work.
      """
    When it comes along from the repository "ledger"
    Then it is not the same flow as before
    And it is the same flow as one that comes along from "ledger" again
