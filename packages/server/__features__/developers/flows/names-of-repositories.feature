Feature: A flow names the repositories that it is for

  A flow may be for some repositories alone. It names them in "repositories" in the flows file, whole or
  by the last part of the name. One that names none is for every repository.

  Scenario: T-Flow says of each flow which repositories it is for, and of one that names none, nothing
    Given these flows, each with a step of the agent's and then a gate:
      | flow            | repositories         |
      | Close the month | ledger               |
      | Quick fix       | quietloop/switchyard |
      | Chore           |                      |
    Then T-Flow has these flows, in this order:
      | flow            | only for             |
      | Close the month | ledger               |
      | Quick fix       | quietloop/switchyard |
      | Chore           |                      |
    And nothing is wrong with the flows file

  Rule: A repository goes by its whole name, or by the last part of it, in letters of any case

    Scenario Outline: "<named>" names quietloop/switchyard
      Given a flow that is only for "ledger" and "<named>"
      Then that flow is for the repository "quietloop/switchyard"

      Examples:
        | named                |
        | quietloop/switchyard |
        | switchyard           |
        | SwitchYard           |
        | QuietLoop/Switchyard |

    Scenario Outline: "<named>" does not name quietloop/switchyard: it is <what>
      Given a flow that is only for "<named>"
      Then that flow is not for the repository "quietloop/switchyard"

      Examples:
        | named                  | what                     |
        | switch                 | a part of the name       |
        | quietloop              | its owner alone          |
        | somebody/switchyard    | the one of another owner |
        | quietloop/switchyard-2 | more than its name       |

    Scenario Outline: A repository with no remote goes by the name of its folder: "<named>" names <which>
      Given a flow that is only for "<named>"
      Then that flow is <whether> the repository "switchyard"

      Examples:
        | named                | which            | whether |
        | switchyard           | it               | for     |
        | quietloop/switchyard | one of quietloop | not for |

    Scenario: A name is compared by its letters, however a disk writes them
      Given a flow that is only for "möbel"
      Then that flow is for the repository "möbel", whether its "ö" is written as one letter or as two marks

    Scenario: A flow that names none is for every repository
      Given a flow that names no repositories
      Then that flow is for the repository "quietloop/switchyard"

    Scenario: So is the flow of work that was added before a flow could name any
      Given work that was stored before a flow could name repositories
      When T-Flow reads that work's flow
      Then that flow names no repositories

  Rule: A name is one as GitHub gives it, or as a folder has it

    Scenario: These are names
      Given the flows file says:
        """
        flows:
          one:
            name: One
            repositories:
              - quietloop/switchyard
              - ~dana/switchyard
              - switchyard
              - a.b-c_d
              - my repo!
              - möbel
              - '2048'
            stages:
              - name: Do
                steps:
                  - { by: agent, name: Do it, guidance: Do it. }
        """
      Then T-Flow has these flows, in this order:
        | flow | only for                                                                           |
        | One  | quietloop/switchyard, ~dana/switchyard, switchyard, a.b-c_d, my repo!, möbel, 2048 |
      And nothing is wrong with the flows file

    Scenario: Addresses, paths and numbers are none: each is a problem that says where it is and what to write
      When the human saves the flows file like this:
        """
        flows:
          one:
            name: One
            repositories:
              - ledger
              - https://github.com/quietloop/switchyard
              - git@github.com:quietloop/switchyard.git
              - quietloop/switchyard.git
              - /code/switchyard
              - ~/code/switchyard
              - ~/switchyard
              - ../switchyard
              - a/b/c
              - ''
              - 2048
            stages:
              - name: Do
                steps:
                  - { by: agent, name: Do it, guidance: Do it. }
        """
      Then the problems of the flows file are:
        | flows.one.repositories[1]: must be a name and no address: quietloop/switchyard, or switchyard alone |
        | flows.one.repositories[2]: must be a name and no address: quietloop/switchyard, or switchyard alone |
        | flows.one.repositories[3]: must be a name and no address: quietloop/switchyard, or switchyard alone |
        | flows.one.repositories[4]: must be a name and no address: quietloop/switchyard, or switchyard alone |
        | flows.one.repositories[5]: must be a name and no address: quietloop/switchyard, or switchyard alone |
        | flows.one.repositories[6]: must be a name and no address: quietloop/switchyard, or switchyard alone |
        | flows.one.repositories[7]: must be a name and no address: quietloop/switchyard, or switchyard alone |
        | flows.one.repositories[8]: must be a name and no address: quietloop/switchyard, or switchyard alone |
        | flows.one.repositories[9]: must be a name and no address: quietloop/switchyard, or switchyard alone |
        | flows.one.repositories[10]: must be a name, in quotes if it is a number                             |

    Scenario Outline: The names are a list, with one at least: <what> is a problem
      When the human saves the flows file like this:
        """
        flows:
          quick-fix:
            name: Quick fix
            repositories: <written>
            stages:
              - name: Fix
                steps:
                  - { by: agent, name: Make the fix, guidance: Fix it. }
        """
      Then the problems of the flows file are:
        | flows.quick-fix.repositories: <problem> |

      Examples:
        | what                  | written    | problem                                                                            |
        | a list of none        | []         | must name at least one repository, or leave it out: the flow is then for every one |
        | a name without a list | switchyard | must be a list, though of one: [switchyard]                                        |
