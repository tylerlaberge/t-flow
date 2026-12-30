Feature: What Claude writes is a flow that T-Flow can run, or no draft at all

  T-Flow reads what Claude wrote by the rules of the flows file. When it breaks one, Claude is told
  what is wrong and writes the flow again. The human sees none of that.

  Rule: What cannot run goes back to Claude

    Scenario: Claude is told every problem and where it is, and its next answer is the draft
      Given Claude will answer with:
        """
        flows:
          bug-fix:
            name: Bug fix
            stages:
              - name: Reproduce
                steps: []
              - name: Fix
                steps:
                  - by: agent
                    name: Fix the bug
        """
      And Claude will write the flow "Bug fix"
      When the human describes the flow "A bug fix. I look the fix over."
      Then the draft is called "Bug fix"
      And Claude was asked for a flow 2 times
      And what Claude was asked last contains each of these:
        | A bug fix. I look the fix over.                                                 |
        | flows.bug-fix.stages[0].steps: a stage needs at least one step                  |
        | flows.bug-fix.stages[1].steps[0].guidance: a step of the agent's needs guidance |
      And what Claude was asked first contains none of these:
        | flows.bug-fix.stages[0].steps |
        | flows.bug-fix.stages[1].steps |

    Scenario Outline: Claude writes again after <answer>
      Given Claude will answer with <answer>
      And Claude will write the flow "Bug fix"
      When the human describes a flow
      Then the draft is called "Bug fix"
      And Claude was asked for a flow 2 times
      And what Claude was asked last contains '<problem>'

      Examples:
        | answer                                                | problem                          |
        | text that is not YAML                                 | not valid YAML                   |
        | a flow that sends changes to a stage it does not have | no stage "nowhere"               |
        | a flow that names repositories                        | Unrecognized key: "repositories" |
        | two flows                                             | write one flow, and not 2        |

    Scenario: Claude is asked three times at most, and then the human is told what was wrong last
      Given Claude will answer with text that is not YAML
      And Claude will answer with a flow that sends changes to a stage it does not have
      And Claude will answer with a flow whose stage has no steps
      When the human describes a flow
      Then the request is refused with status 502 and the code "flow_not_written"
      And the refusal says "Claude did not write a flow that T-Flow can run."
      And the only problem that the refusal names is "flows.bug-fix.stages[0].steps: a stage needs at least one step"
      And Claude was asked for a flow 3 times
      And Claude is at work on no flow

  Rule: What Claude says around the flow does no harm

    Scenario: An answer with words around the flow is read for the flow alone
      Given Claude will answer with:
        """
        Here is the flow you described:

        ```yaml
        flows:
          spike:
            name: Spike
            stages:
              - name: Try it
                steps:
                  - by: agent
                    name: Try it
                    guidance: Try the quickest thing.
        ```

        Tell me if a step should be yours.
        """
      When the human describes a flow
      Then the draft is written as:
        """
        flows:
          spike:
            name: Spike
            stages:
              - name: Try it
                steps:
                  - by: agent
                    name: Try it
                    guidance: Try the quickest thing.
        """
      And Claude was asked for a flow 1 time
