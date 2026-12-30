Feature: The app draws a session so that a person can follow it

  An agent writes far more tool calls than words. The words stand out, and the calls stay out of the way.

  Scenario: Words and tool calls stand in the order in which they were written, calls in a row as one run
    Given a session with these lines:
      | line           | words     |
      | the agent said | First.    |
      | a tool call    | Read a.ts |
      | a tool call    | Read b.ts |
      | the agent said | Then.     |
    When the app draws that session
    Then from the top the human sees:
      | what                         | words                |
      | what the agent said          | First.               |
      | tool calls, each on its line | Read a.ts, Read b.ts |
      | what the agent said          | Then.                |

  Rule: A run of six tool calls or more folds into one line once it is over

    Scenario: It folds when something follows it, and the line says what the calls were
      Given a session with these lines:
        | line           | words                      |
        | a tool call    | Read a.ts                  |
        | a tool call    | Read b.ts                  |
        | a tool call    | Read c.ts                  |
        | a tool call    | Read d.ts                  |
        | a tool call    | Read e.ts                  |
        | a tool call    | Read f.ts                  |
        | the agent said | There is no limiter today. |
      When the app draws that session
      Then from the top the human sees:
        | what                             | words                      |
        | one line for a run of tool calls | 6 tool calls: 6 Read       |
        | what the agent said              | There is no limiter today. |

    Scenario: A shorter run does not fold
      Given a session with these lines:
        | line           | words                      |
        | a tool call    | Read a.ts                  |
        | a tool call    | Read b.ts                  |
        | a tool call    | Read c.ts                  |
        | a tool call    | Read d.ts                  |
        | a tool call    | Read e.ts                  |
        | the agent said | There is no limiter today. |
      When the app draws that session
      Then from the top the human sees:
        | what                         | words                                                 |
        | tool calls, each on its line | Read a.ts, Read b.ts, Read c.ts, Read d.ts, Read e.ts |
        | what the agent said          | There is no limiter today.                            |

    Scenario: It stays open while it is the newest thing in the session
      Given a session with these lines:
        | line        | words     |
        | a tool call | Read a.ts |
        | a tool call | Read b.ts |
        | a tool call | Read c.ts |
        | a tool call | Read d.ts |
        | a tool call | Read e.ts |
        | a tool call | Read f.ts |
      When the app draws that session
      Then from the top the human sees:
        | what                         | words                                                            |
        | tool calls, each on its line | Read a.ts, Read b.ts, Read c.ts, Read d.ts, Read e.ts, Read f.ts |

    Scenario: It stays open while a call in it still runs
      Given a session with these lines:
        | line                  | words     |
        | a tool call           | Read a.ts |
        | a tool call           | Read b.ts |
        | a tool call           | Read c.ts |
        | a tool call           | Read d.ts |
        | a tool call           | Read e.ts |
        | a tool call           | Read f.ts |
        | a tool call that runs | Read g.ts |
        | the agent said        | Next.     |
      When the app draws that session
      Then from the top the human sees:
        | what                         | words                                                                       |
        | tool calls, each on its line | Read a.ts, Read b.ts, Read c.ts, Read d.ts, Read e.ts, Read f.ts, Read g.ts |
        | what the agent said          | Next.                                                                       |

  Rule: Each thing is drawn once, where it belongs

    Scenario: What a subagent calls stands inside of the call that started the subagent
      Given a session with these lines:
        | line        | words               | inside              |
        | a tool call | Agent code-reviewer |                     |
        | a tool call | Read csv-stream.ts  | Agent code-reviewer |
      When the app draws that session
      Then from the top the human sees:
        | what                         | words                                    |
        | tool calls, each on its line | Agent code-reviewer (Read csv-stream.ts) |

    Scenario: A call is drawn as it last was, when its line is written anew
      Given a session with these lines:
        | line                  | words                |
        | a tool call that runs | Bash pnpm vitest run |
      And the tool call "Bash pnpm vitest run" of that session ended with "exit 0"
      When the app draws that session
      Then from the top the human sees:
        | what                         | words                        |
        | tool calls, each on its line | Bash pnpm vitest run: exit 0 |

    Scenario: What the agent was told stands under the mark of its step, though it was written first
      Given a session with these lines:
        | line               | words           |
        | the agent was told | Read the issue. |
        | the step began     |                 |
      When the app draws that session
      Then from the top the human sees:
        | what                    | words                 |
        | the mark of a step      | Plan · Write the plan |
        | what the agent was told | Read the issue.       |
