Feature: The human adds a draft, and it is a flow like any other

  Adding puts the draft into the flows file, `~/.t-flow/flows.yaml`. That is the human's own file: nothing
  else in it changes.

  The human has the flows "GitHub issue", which is the default, "Quick fix" and "Hardened change".

  Rule: The flow goes into the flows file, after those that are there

    Scenario: The new flow is the last, and the default stays the default
      Given the human has the draft "Bug fix"
      When the human adds the draft
      Then the flow that was added is called "Bug fix", has the id "bug-fix" and is not the default
      And T-Flow has these flows, in this order:
        | id              | default |
        | github-issue    | yes     |
        | quick-fix       |         |
        | hardened-change |         |
        | bug-fix         |         |

    Scenario: Everything that the file said stays, a comment too
      Given the flows file has the comment "# Our flows. Ask Dana before changing the first." at its top
      And the human has a draft that is written as:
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
      When the human adds the draft
      Then the flows file says what it said before, and after an empty line:
        """
          spike:
            name: Spike
            stages:
              - name: Try it
                steps:
                  - by: agent
                    name: Try it
                    guidance: Try the quickest thing.
        """

    Scenario: What is added is the flow that the human saw
      Given the human has a draft of the flow that T-Flow shows Claude as an example
      When the human adds the draft
      Then the flow that was added is in everything the one that the draft showed
      And the flow that was added has 5 stages

    Scenario: A second flow of the same name gets an id of its own
      Given the human has the draft "Bug fix"
      And the human added the draft
      When the human adds the draft
      Then the flow that was added is called "Bug fix", has the id "bug-fix-2" and is not the default
      And T-Flow has these flows, in this order:
        | id              | flow            |
        | github-issue    | GitHub issue    |
        | quick-fix       | Quick fix       |
        | hardened-change | Hardened change |
        | bug-fix         | Bug fix         |
        | bug-fix-2       | Bug fix         |

    Scenario: It never takes the default from the flow that has it, whatever Claude wrote
      Given Claude will write the flow "Bug fix" with "default: true" in it
      And the human has the draft of that
      When the human adds the draft
      Then T-Flow says that the flows are in "~/.t-flow/flows.yaml", and that nothing is wrong with the file
      And T-Flow has these flows, in this order:
        | id              | default |
        | github-issue    | yes     |
        | quick-fix       |         |
        | hardened-change |         |
        | bug-fix         |         |

  Rule: It can be used at once, and stays

    Scenario: Work can follow it, and its agent is told the first step
      Given the human added the flow "Bug fix"
      When the human adds the work "Retries loop forever on a 410" to the flow "Bug fix"
      Then the work is on the step "Write a failing test" of the stage "Reproduce", in cycle 1
      And the last thing its agent was told contains each of these:
        | Reproduce the bug in a test that fails. Change no other code. |

    Scenario: The app is told, as when the file is saved by hand
      Given the human has the draft "Bug fix"
      And the app listens to what changes
      When the human adds the draft
      Then the app is told that nothing is wrong with the flows file "~/.t-flow/flows.yaml", and of these flows:
        | github-issue    |
        | quick-fix       |
        | hardened-change |
        | bug-fix         |

    Scenario: It is still there after a restart
      Given the human added the flow "Bug fix"
      And T-Flow restarted
      Then T-Flow has these flows, in this order:
        | id              |
        | github-issue    |
        | quick-fix       |
        | hardened-change |
        | bug-fix         |

  Rule: What cannot be added is refused, and the file is as it was

    Scenario Outline: It is refused to add <what>
      When the human adds <what>
      Then the request is refused with status 400 and the code "invalid_input"
      And the refusal, or a problem that it names, says "<problem>"
      And the flows file is as it was

      Examples:
        | what                            | problem                                                        |
        | a flow whose stage has no steps | flows.bug-fix.stages[0].steps: a stage needs at least one step |
        | text that is not YAML           | The flow is not valid YAML.                                    |
        | two flows                       | flows: write one flow, and not 2                               |

    Scenario: Nothing is added while the flows file is not valid: it is to be put right first
      Given the human has the draft "Bug fix"
      And the human saved this as the flows file, and it is not valid:
        """
        flows:
          broken:
            name: Broken
            stages: []
        """
      When the human adds the draft
      Then the request is refused with status 409 and the code "flows_not_valid"
      And the refusal says ".t-flow/flows.yaml is not valid"
      And the flows file still says:
        """
        flows:
          broken:
            name: Broken
            stages: []
        """
