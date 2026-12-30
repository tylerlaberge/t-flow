Feature: T-Flow does not start on a flows file that is not valid

  It names the file, and every problem in it at once: where in the file each is, and what is wrong.

  Rule: The file holds flows, of which one at most is marked as the default

    Scenario: Two flows marked as the default
      Given these flows, each with a step of the agent's and then a gate:
        | flow | default |
        | One  | yes     |
        | Two  | yes     |
      When the human starts T-Flow
      Then T-Flow does not start, and says:
        """
        ~/.t-flow/flows.yaml is not valid.
          flows.two.default: only one flow can be the default, and "one" is already
        """

    Scenario: A file that does not have its flows under the word "flows"
      Given the flows file says "flow: {}"
      When the human starts T-Flow
      Then T-Flow does not start, and says:
        """
        ~/.t-flow/flows.yaml is not valid.
          flows: must hold flows, each under an id of its own
        """

    Scenario: A file that is not YAML
      Given the flows file says "flows: ["
      When the human starts T-Flow
      Then T-Flow does not start, and says "~/.t-flow/flows.yaml is not valid YAML."

  Rule: Nothing is taken for a file that has no flows, unless it is one

    Scenario: A link that leads nowhere, in the place of the file
      Given the flows file is a link that leads nowhere
      When the human starts T-Flow
      Then T-Flow does not start, and says:
        """
        ~/.t-flow/flows.yaml cannot be read.
          It is a link that leads nowhere.
        """

  Rule: Every problem is named at once

    Scenario: Several steps that are not valid
      Given the flows file says:
        """
        flows:
          broken:
            name: Broken
            stages:
              - name: Build
                steps:
                  - { by: robot, name: Do it, guidance: Do the work. }
                  - { by: agent, name: Check it }
        """
      When the human starts T-Flow
      Then T-Flow does not start, and says:
        """
        ~/.t-flow/flows.yaml is not valid.
          flows.broken.stages[0].steps[0].by: a step is done by agent or human
          flows.broken.stages[0].steps[1].guidance: a step of the agent's needs guidance: what the agent is told at this step
        """

    Scenario: What a flow lacks, and a rule that it breaks
      Given the flows file says:
        """
        flows:
          broken:
            name: Broken
            changes_return_to: nowhere
            stages:
              - name: Build
                steps: []
        """
      When the human starts T-Flow
      Then T-Flow does not start, and says:
        """
        ~/.t-flow/flows.yaml is not valid.
          flows.broken.stages[0].steps: a stage needs at least one step
          flows.broken.changes_return_to: there is no stage "nowhere" in this flow
        """
