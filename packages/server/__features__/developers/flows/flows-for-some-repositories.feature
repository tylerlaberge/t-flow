Feature: Work follows a flow that is for its repository

  A flow may name the repositories that it is for. It is then a flow to follow there and nowhere else. The
  work here is in quietloop/switchyard, where T-Flow was opened, unless a scenario says otherwise.

  Rule: A flow is followed by work in the repositories that it names, and by no other

    Scenario Outline: Work follows a flow that names its repository as "<named>"
      Given these flows, each with a step of the agent's and then a gate:
        | flow            | repositories    |
        | Close the month | ledger          |
        | Quick fix       | ledger, <named> |
      When the human adds the work "Bump Node to 22" to the flow "Quick fix"
      Then the work follows the flow "Quick fix"
      And the work is on the step "Do the work" of the stage "Work", in cycle 1
      And its agent is working

      Examples:
        | named                |
        | switchyard           |
        | quietloop/switchyard |
        | QuietLoop/Switchyard |

    Scenario Outline: Work on a flow for <which> is refused, and nothing is made of it
      Given these flows, each with a step of the agent's and then a gate:
        | flow            | repositories   |
        | Close the month | <repositories> |
        | Chore           |                |
      When the human adds the work "Close November" to the flow "Close the month"
      Then the request is refused with status 400 and the code "invalid_input"
      And the refusal says '"Close the month" is for <repositories>, and not for quietloop/switchyard.'
      And there is no work, no branch and no worktree

      Examples:
        | which                      | repositories        |
        | another repository         | ledger              |
        | a part of its name         | switch              |
        | the switchyard of somebody | somebody/switchyard |

  Rule: Work that names no flow follows one that is for its repository

    Scenario Outline: It follows <which>
      Given these flows, each with a step of the agent's and then a gate:
        | flow            | repositories         | default        |
        | Close the month | ledger               | <the ledger's> |
        | Quick fix       | quietloop/switchyard |                |
        | Chore           |                      | <everyone's>   |
      When the human adds the work "Tidy up", and names no flow
      Then the work follows the flow "<flow>"

      Examples:
        | which                               | flow      | the ledger's | everyone's |
        | the default, where that is for it   | Chore     |              | yes        |
        | else the first that is, in the file | Quick fix | yes          |            |

    Scenario: Where no flow is for the repository, work is refused
      Given these flows, each with a step of the agent's and then a gate:
        | flow            | repositories |
        | Close the month | ledger       |
      When the human adds the work "Tidy up", and names no flow
      Then the request is refused with status 400 and the code "unknown_flow"
      And the refusal says "No flow is for quietloop/switchyard yet. Add one first."
      And there is no work on the board

    Scenario: T-Flow says so as it starts there
      Given these flows, each with a step of the agent's and then a gate:
        | flow            | repositories |
        | Close the month | ledger       |
      When the human starts T-Flow
      Then T-Flow starts, and says "No flow is for this repository yet: add one on the Flows page of the app."

  Rule: Two repositories have flows and a default of their own, out of the one file

    Background:
      Given these flows, each with a step of the agent's and then a gate:
        | flow            | repositories         | default |
        | Close the month | ledger               | yes     |
        | Quick fix       | quietloop/switchyard |         |
        | Chore           |                      |         |
      And quietloop/ledger is on the board too

    Scenario Outline: Work in "<repository>" that names no flow follows "<flow>"
      When the human adds the work "Tidy up" in "<repository>", and names no flow
      Then the work is in "<repository>", on the flow "<flow>"

      Examples:
        | repository | flow            |
        | ledger     | Close the month |
        | switchyard | Quick fix       |

    Scenario: The flow of one is refused in the other
      When the human adds the work "Close November" in "ledger" to the flow "Quick fix"
      Then the request is refused with status 400 and the code "invalid_input"
      And the refusal says '"Quick fix" is for quietloop/switchyard, and not for quietloop/ledger.'

  Rule: What a flow is for says what is offered for new work, and touches no other

    Background:
      Given these flows, each with a step of the agent's and then a gate:
        | flow            | repositories         |
        | Close the month | ledger               |
        | Quick fix       | quietloop/switchyard |
      And the work "Bump Node to 22" on the flow "Quick fix"
      And the human changed the repositories of the flow "Quick fix" to "ledger" in the flows file

    Scenario: New work is refused by a flow that is for another repository from then on
      When the human adds the work "Bump it to 24" to the flow "Quick fix"
      Then the request is refused with status 400 and the code "invalid_input"
      And the refusal says '"Quick fix" is for ledger, and not for quietloop/switchyard.'

    Scenario: Work that is on it goes on to its end, through a restart and a request for changes
      Given T-Flow restarted
      And its agent handed over "Node 22"
      And the human asked for changes with the note "The lock file is missing."
      When each step after that is handed over or approved
      Then the work is done, in cycle 2
      And the work is in "switchyard", on the flow "Quick fix"
