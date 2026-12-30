Feature: What a flow is called in the flows file, and how it is written there

  Rule: A flow gets an id that no other flow has, made from its name

    Scenario Outline: The flow "<name>" gets the id "<id>": <why>
      Given a flow that Claude called "<name>" and wrote with the id "<written>"
      When it is added to flows with the ids "<others>"
      Then its id is "<id>"

      Examples:
        | name    | written | others             | id        | why                                        |
        | Bug fix | written |                    | bug-fix   | it comes from the name                     |
        | Bug fix | written | bug-fix            | bug-fix-2 | another flow has that                      |
        | Bug fix | written | bug-fix, bug-fix-2 | bug-fix-3 | others have both of those                  |
        | 修正      | fix     |                    | fix       | the name has no letter that an id may hold |
        | 修正      | 修正      |                    | flow      | neither has one                            |

  Rule: A draft is written as a person would write it

    Scenario: Read again, it is the same draft
      Given a draft of the flow that T-Flow shows Claude as an example
      When the draft is read again, as it is written
      Then it is the same draft, word for word
      And it has 5 stages

    Scenario: What two steps share is written out twice, and not as a link between them
      When Claude writes this flow:
        """
        flows:
          twice:
            name: Twice
            stages:
              - name: Do
                steps:
                  - &step { by: agent, name: Do it, guidance: Do the work. }
                  - *step
        """
      Then its draft is written as:
        """
        flows:
          twice:
            name: Twice
            stages:
              - name: Do
                steps:
                  - by: agent
                    name: Do it
                    guidance: Do the work.
                  - by: agent
                    name: Do it
                    guidance: Do the work.
        """

  Rule: What holds no flow is refused

    Scenario Outline: <what> is refused as not being one flow
      When T-Flow reads <text> as one flow
      Then it is refused with the problem "flows: write one flow, and not 0"

      Examples:
        | what               | text        |
        | A file of no flows | "flows: {}" |
        | Nothing at all     | ""          |
        | A comment alone    | "# a flow"  |
