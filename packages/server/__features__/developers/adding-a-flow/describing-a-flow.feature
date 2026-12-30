Feature: The human describes a flow, and Claude writes it

  The human says in their own words what the work is, what the agent does and where they want to
  approve. Claude writes a flow from that. It is a draft: nothing is saved before the human adds it.

  Rule: The draft is the flow that Claude wrote

    Background:
      Given Claude will answer with:
        """
        flows:
          bug-fix:
            name: Bug fix
            description: "For a bug: reproduce it in a test, fix it, and have the fix looked over."
            input: description
            changes_return_to: reproduce
            stages:
              - id: reproduce
                name: Reproduce
                steps:
                  - by: agent
                    name: Write a failing test
                    guidance: Reproduce the bug in a test that fails. Change no other code.
              - id: fix
                name: Fix
                steps:
                  - by: agent
                    name: Fix the bug
                    guidance: Make the failing test pass, then run the checks.
                  - by: human
                    name: Look it over
                    guidance: You judge the fix and the test that proves it.
        """

    Scenario: The draft says what the flow is called, what it is for and what it takes
      When the human describes the flow "A bug fix. I look the fix over."
      Then the draft is called "Bug fix"
      And the draft is for this: "For a bug: reproduce it in a test, fix it, and have the fix looked over."
      And the draft takes a description
      And the draft is not the default

    Scenario: The draft has the stages and steps, and says who does each
      When the human describes the flow "A bug fix. I look the fix over."
      Then the steps of the draft are:
        | stage     | step                 | by    |
        | Reproduce | Write a failing test | agent |
        | Fix       | Fix the bug          | agent |
        | Fix       | Look it over         | human |

    Scenario: The draft says what the agent is told at each step, and where changes return
      When the human describes the flow "A bug fix. I look the fix over."
      Then the steps of the draft are:
        | step                 | guidance                                                      | changes return to |
        | Write a failing test | Reproduce the bug in a test that fails. Change no other code. | nowhere           |
        | Fix the bug          | Make the failing test pass, then run the checks.              | nowhere           |
        | Look it over         | You judge the fix and the test that proves it.                | reproduce         |

    Scenario: The draft is also written out, as it would stand in the flows file
      When the human describes the flow "A bug fix. I look the fix over."
      Then the draft is written just as Claude wrote it

    Scenario: A draft is not a flow yet: nothing is saved
      When the human describes the flow "A bug fix. I look the fix over."
      Then the draft is called "Bug fix"
      And the flows file is as it was
      And T-Flow has these flows, in this order:
        | flow            |
        | GitHub issue    |
        | Quick fix       |
        | Hardened change |

  Rule: A flow says what its work is given as, and takes a description when it does not say

    Scenario Outline: A flow that <says> takes <what>
      Given Claude will write a flow that <says>
      When the human describes a flow
      Then the draft takes <what>

      Examples:
        | says               | what          |
        | says "input: link" | a link        |
        | names no input     | a description |

  Rule: The human waits for Claude, for as long as they want the flow

    Scenario: The draft is there when Claude has written it
      Given the human described a flow, and Claude is at work on it
      When Claude writes the flow "Bug fix"
      Then the draft is called "Bug fix"
      And Claude is at work on no flow

    Scenario: Claude is not kept at it for a human who has gone away
      Given the human described a flow, and Claude is at work on it
      When the human goes away
      Then Claude is at work on no flow

    Scenario: When Claude cannot be asked, the human is told why, and Claude is not asked again
      Given Claude cannot be asked: "Claude is not signed in: sign in to Claude Code, or set ANTHROPIC_API_KEY"
      When the human describes a flow
      Then the request is refused with status 502 and the code "claude_unavailable"
      And the refusal says "Claude is not signed in: sign in to Claude Code, or set ANTHROPIC_API_KEY"
      And Claude was asked for a flow 1 time

  Rule: A description is needed, of 4,000 characters at most

    Scenario Outline: A description <what> is refused, and Claude is not asked
      When the human describes a flow <how>
      Then the request is refused with status 400 and the code "invalid_input"
      And Claude was asked for no flow

      Examples:
        | what                         | how                              |
        | with nothing in it           | in no characters at all          |
        | of spaces alone              | in spaces and a line break alone |
        | longer than 4,000 characters | in 4001 characters               |

    Scenario: A description of 4,000 characters is taken
      Given Claude will write the flow "Bug fix"
      When the human describes a flow in 4000 characters
      Then the draft is called "Bug fix"
