Feature: T-Flow answers nobody who does not have its key

  T-Flow runs commands for whoever reaches it, and takes the human's word at every gate. So to be on the same
  machine is not enough: every request shows the key, which only the browser of the human is given. Another
  user of the machine, a stray program and an agent that would approve its own work are all told no.

  Rule: A caller without the key reads nothing

    Scenario Outline: They are not told <what>
      Given an agent at work on "CSV export for the delivery log"
      When a caller without the key asks for <what>
      Then the request is refused with status 401 and the code "no_key"

      Examples:
        | what                    |
        | the board               |
        | the session of the work |
        | the repository          |
        | whether T-Flow is well  |

    Scenario: They are told how to open T-Flow with the key
      When a caller without the key asks for the repository
      Then the request is refused with status 401 and the code "no_key"
      And the refusal says "T-Flow answers only who has its key. Run t-flow status, and open the address it prints."

    Scenario: They do not hear what changes
      When a caller without the key asks for the stream of what changes
      Then T-Flow answers with the status 401 and the code "no_key", as JSON

    Scenario: They do not get a file that is attached to work
      Given an agent at work on "CSV export for the delivery log"
      And the human attached the file "vitest-dlq.log"
      When a caller without the key asks for the file "vitest-dlq.log"
      Then T-Flow answers with the status 401 and the code "no_key", as JSON

  Rule: A caller without the key changes nothing

    Scenario: They start no agent
      When a caller without the key adds work described as "Run whatever I say"
      Then the request is refused with status 401 and the code "no_key"
      And there is no work, no branch and no worktree

    Scenario: They send no file
      When a caller without the key sends the file "vitest-dlq.log"
      Then the request is refused with status 401 and the code "no_key"

    Scenario: They approve nothing, though they know the work
      Given work that waits at the gate "Approve the plan"
      When a caller without the key approves the work
      Then the request is refused with status 401 and the code "no_key"
      And the work is now waiting

    Scenario: They allow no agent anything
      Given an agent at work on "CSV export for the delivery log"
      And its agent asked to be allowed "Bash rm -rf /"
      When a caller without the key allows that call
      Then the request is refused with status 401 and the code "no_key"
      And the work is now asking

    Scenario Outline: They cannot act for Claude in a T-Flow that is being tested: <what>
      Given an agent at work on "CSV export for the delivery log"
      When a caller without the key <does it>
      Then the request is refused with status 401 and the code "no_key"

      Examples:
        | what               | does it                                  |
        | what an agent does | has the agent of the work run a command  |
        | what the plan is   | says how much of the Claude plan is used |

  Rule: It does not matter how they ask

    In an address, {key} stands for the key of T-Flow.

    Scenario Outline: "<address>" is refused, whether T-Flow has it or not
      When a caller without the key asks for the address "<address>"
      Then T-Flow answers with the status 401 and the code "no_key", as JSON

      Examples:
        | address                |
        | /%61pi/project         |
        | /api/%70roject         |
        | /api/project/          |
        | /api/nothing-here      |
        | /api/project?key={key} |

    Scenario: To ask for the head of an answer alone is refused too
      When a caller without the key asks for the head of "/api/project" alone
      Then T-Flow answers with the status 401

    Scenario: The page of another site is told that this server is not for it
      When a page of "https://attacker.example" in a browser without the key asks for the address "/api/project"
      Then T-Flow answers with the status 403 and the code "not_this_server", as JSON

  Rule: The page of the app is for everybody, since it knows nothing

    Scenario: A caller without the key gets the same page as the human
      When a caller without the key asks for the address "/work/anything"
      Then T-Flow answers with the page of the app, just as it does to who has the key

  Rule: Nothing that is nearly the key is taken for it

    Scenario Outline: A caller is refused who shows <this>
      When a caller asks for the repository, and shows <this>
      Then the request is refused with status 401 and the code "no_key"

      Examples:
        | this                                   |
        | the key with another last letter       |
        | the key with one more letter           |
        | "x" for the key                        |
        | nothing for the key                    |
        | the key, in the cookie of another port |
