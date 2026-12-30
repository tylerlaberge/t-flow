Feature: The tab "Details" says what the work is, and what is known of it

  Scenario: It has the work as the human described it
    Given an agent at work on this:
      """
      Bump Node to 22 and fix the Docker build

      The image still installs Node 20.
      """
    When the human opens the details of the work
    Then the details say of the work "The image still installs Node 20."

  Rule: The facts of the work are in a list

    Scenario: Its flow, its cycle, its branch, its worktree and its links
      Given an agent at work on "Rate-limit the events API"
      And the work came to the step "Implement"
      When the human opens the details of the work
      Then the details have these facts:
        | Flow   | GitHub issue 5 stages · 4 gates |
        | Cycle  | 1                               |
        | Branch | tf/rate-limit-the-events-api    |
        | Links  | none yet                        |
      And the details name the folder of its worktree

    Scenario: The cycle, with where the human asked for changes
      Given work that waits at the gate "Approve the code"
      And the human asked for changes with the note "Replays must keep their key."
      When the human opens the details of the work
      Then the details have these facts:
        | Cycle | 2 changes requested once, at Approve the code |

    Scenario: The tokens, with about what they cost
      Given work whose agent is on the step "Implement"
      And that agent has used 1840000 tokens in and 96000 out, for 7.42 dollars
      When the human opens the details of the work
      Then the details have these facts:
        | Tokens | 1.84M in · 96k out about $7.42 |

  Rule: While the agent works it says what it is on

    Scenario: The step, and the todo list of the agent
      Given work whose agent is on the step "Implement"
      And its agent wrote this todo list:
        | item                                       | state   |
        | Add the replay_of column and its migration | done    |
        | Cap a replay at 500 deliveries             | current |
        | Update the OpenAPI spec                    | pending |
      When the human opens the details of the work
      Then the details say that its agent is on "Develop · Implement" now
      And the details have the todo list "The agent's todo list: 1 of 3 done", with these items:
        | Add the replay_of column and its migration |
        | Cap a replay at 500 deliveries             |
        | Update the OpenAPI spec                    |

  Rule: It tells how long each stage of this cycle took the agent, and waited on the human

    Scenario: The stages that the work came to are in a table
      Given work whose agent is on the step "Implement"
      When the human opens the details of the work
      Then the details have this table of the time that the cycle took:
        | Stage   | Agent  | Waiting on you |
        | Plan    | {time} | {time}         |
        | TDD     | {time} | {time}         |
        | Develop | {time} | none           |
