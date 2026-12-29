Feature: Where in the flows file a new flow goes

  The flows file is the human's own, comments and all. A flow that is added goes after the last one
  there, and what they wrote stays as they wrote it.

  Rule: It goes after the last flow

    Scenario: There is a line between them, and nothing before it changes
      Given a flows file that says:
        """
        # Ours.
        flows:
          tiny:
            name: Tiny   # the small one
            stages:
              - name: Do
                steps: [{ by: agent, name: Do it, guidance: Do the work. }]
        """
      When the flow "Spike" is put into it
      Then the file says:
        """
        # Ours.
        flows:
          tiny:
            name: Tiny   # the small one
            stages:
              - name: Do
                steps: [{ by: agent, name: Do it, guidance: Do the work. }]

          spike:
            name: Spike
            stages:
              - name: Try it
                steps:
                  - by: agent
                    name: Try it
                    guidance: Try the quickest thing.
        """

    Scenario: It is as far in as the flows that are there
      Given a flows file that says:
        """
        flows:
              tiny:
                name: Tiny
                stages:
                  - name: Do
                    steps: [{ by: agent, name: Do it, guidance: Do the work. }]
        """
      When the flow "Spike" is put into it
      Then the file says:
        """
        flows:
              tiny:
                name: Tiny
                stages:
                  - name: Do
                    steps: [{ by: agent, name: Do it, guidance: Do the work. }]

              spike:
                name: Spike
                stages:
                  - name: Try it
                    steps:
                      - by: agent
                        name: Try it
                        guidance: Try the quickest thing.
        """

    Scenario: A file whose last line does not end is no trouble
      Given a flows file with the flow "tiny", whose last line does not end
      When the flow "Spike" is put into it
      Then the flows in the file are "tiny" and "spike"

    Scenario: It stays among the flows when something else comes after them
      Given a flows file that says:
        """
        flows:
          tiny:
            name: Tiny   # the small one
            stages:
              - name: Do
                steps: [{ by: agent, name: Do it, guidance: Do the work. }]

        notes: Ask Dana first.
        """
      When the flow "Spike" is put into it
      Then the flows in the file are "tiny" and "spike"
      And the file still has "# the small one"
      And the last line of the file is "notes: Ask Dana first."

    Scenario: Flows that are written in braces stay, and so do the comments
      Given a flows file that says:
        """
        # Ours.
        flows: { tiny: { name: Tiny, stages: [{ name: Do, steps: [{ by: human, name: Do }] }] } }
        """
      When the flow "Spike" is put into it
      Then the flows in the file are "tiny" and "spike"
      And the file still has "# Ours."

    Scenario: What the agent is told keeps its lines, an empty one among them
      Given a flows file with the flow "tiny"
      When a flow is put into it whose agent is told:
        """
        Try the quickest thing.

        Say what you learned.
        """
      Then the agent of the last flow in the file is told:
        """
        Try the quickest thing.

        Say what you learned.
        """

  Rule: The first flow of a file goes below what the file says already

    Scenario Outline: With <what>, how a flow is written stands above it
      Given <what>
      When the flow "Spike" is put into it
      Then the file begins with "# Your flows, for every repository"
      And the only flow in the file is "spike"

      Examples:
        | what                                  |
        | no flows file                         |
        | a flows file with an empty line alone |

    Scenario Outline: The human's own comments stay above it, in a file with <what>
      Given a flows file that has two lines of comments, "# Ours." and "# Ask Dana first.", and then <what>
      When the flow "Spike" is put into it
      Then the file begins with these lines:
        | # Ours.           |
        | # Ask Dana first. |
      And the file does not say how a flow is written
      And the only flow in the file is "spike"

      Examples:
        | what         |
        | nothing more |
        | "flows: {}"  |
        | "flows:"     |
