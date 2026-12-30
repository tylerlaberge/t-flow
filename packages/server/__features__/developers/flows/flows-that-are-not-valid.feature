Feature: T-Flow does not start on a flow that it could not run

  It says where in the flows file the problem is, and what is wrong there.

  Rule: Each step says who does it, and each has what it needs

    Scenario Outline: A file is not valid that has <what>
      Given the flows file says:
        """
        flows:
          broken:
            name: Broken
            stages:
              - name: Build
                steps:
                  - <step>
        """
      When the human starts T-Flow
      Then T-Flow does not start, and says:
        """
        ~/.t-flow/flows.yaml is not valid.
          flows.broken.stages[0].steps[0].<problem>
        """

      Examples:
        | what                             | step                                               | problem                                                                             |
        | a step of neither's              | { by: robot, name: Do it, guidance: Do the work. } | by: a step is done by agent or human                                                |
        | an agent's step with no guidance | { by: agent, name: Do it }                         | guidance: a step of the agent's needs guidance: what the agent is told at this step |
        | a step with no name              | { by: agent, guidance: Do the work. }              | name: a step needs a name                                                           |

  Rule: A flow has stages, and each stage has steps and an id of its own

    Scenario: A flow with no stages
      Given the flows file says:
        """
        flows:
          broken:
            name: Broken
            stages: []
        """
      When the human starts T-Flow
      Then T-Flow does not start, and says:
        """
        ~/.t-flow/flows.yaml is not valid.
          flows.broken.stages: a flow needs at least one stage
        """

    Scenario: A stage with no steps
      Given the flows file says:
        """
        flows:
          broken:
            name: Broken
            stages:
              - name: Build
                steps: []
        """
      When the human starts T-Flow
      Then T-Flow does not start, and says:
        """
        ~/.t-flow/flows.yaml is not valid.
          flows.broken.stages[0].steps: a stage needs at least one step
        """

    Scenario Outline: Two stages with one id: <how>
      Given the flows file says:
        """
        flows:
          broken:
            name: Broken
            stages:
              - { <first>, steps: [{ by: human, name: One }] }
              - { <second>, steps: [{ by: human, name: Two }] }
        """
      When the human starts T-Flow
      Then T-Flow does not start, and says:
        """
        ~/.t-flow/flows.yaml is not valid.
          flows.broken.stages[1].id: "build" is used twice: give each stage an id of its own
        """

      Examples:
        | how                    | first                  | second                       |
        | both have it written   | id: build, name: Build | id: build, name: Build again |
        | their names come to it | name: Build            | name: build                  |

  Rule: A request for changes returns to a stage of the flow, at or before the gate

    Scenario: Changes that return to a stage that is not there
      Given the flows file says:
        """
        flows:
          broken:
            name: Broken
            changes_return_to: nowhere
            stages:
              - name: Build
                steps:
                  - { by: agent, name: Do it, guidance: Do the work. }
                  - { by: human, name: Judge it }
        """
      When the human starts T-Flow
      Then T-Flow does not start, and says:
        """
        ~/.t-flow/flows.yaml is not valid.
          flows.broken.changes_return_to: there is no stage "nowhere" in this flow
        """

    Scenario Outline: Changes that return to a stage after the gate, which <who> names
      Given the flows file says:
        """
        flows:
          broken:
            name: Broken
            <of the flow>
            stages:
              - name: Build
                steps:
                  - { by: agent, name: Do it, guidance: Do the work. }
                  - { by: human, name: Judge it<of the gate> }
              - name: Ship
                steps:
                  - { by: human, name: Ship it }
        """
      When the human starts T-Flow
      Then T-Flow does not start, and says:
        """
        ~/.t-flow/flows.yaml is not valid.
          flows.broken.stages[0].steps[1].changes_return_to: "ship" comes after this step: changes return to this stage or an earlier one
        """

      Examples:
        | who      | of the flow             | of the gate               |
        | the gate |                         | , changes_return_to: ship |
        | the flow | changes_return_to: ship |                           |

  Rule: A flow is for every repository, and cannot be kept to some

    Scenario: Flows that name repositories: T-Flow names each of them, so that the human knows what to delete
      Given the flows file says:
        """
        flows:
          quick-fix:
            name: Quick fix
            repositories: [switchyard]
            stages: [{ name: Fix, steps: [{ by: human, name: Fix it }] }]
          chore:
            name: Chore
            stages: [{ name: Do, steps: [{ by: human, name: Do it }] }]
          close-the-month:
            name: Close the month
            repositories: [quietloop/ledger]
            stages: [{ name: Close, steps: [{ by: human, name: Close it }] }]
        """
      When the human starts T-Flow
      Then T-Flow does not start, and says:
        """
        ~/.t-flow/flows.yaml is not valid.
          flows.quick-fix: Unrecognized key: "repositories"
          flows.close-the-month: Unrecognized key: "repositories"
        """
