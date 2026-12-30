Feature: Under the call that it would allow, a permission tells all that the line of the call does not

  Scenario: What a write would put into a file, and how much there is to read
    When an agent asks to be allowed a call that:
      | puts in | on: push\njobs: {}\n |
    Then the human reads under the call:
      | heading                       | text                 | drawn as |
      | Writes 2 lines, 18 characters | on: push\njobs: {}\n | put in   |

  Scenario: What an edit would take out, and what it would put in the place of that
    When an agent asks to be allowed a call that:
      | takes out | on: pull_request |
      | puts in   | on: push         |
    Then the human reads under the call:
      | heading                        | text             | drawn as  |
      | Replaces 1 line, 16 characters | on: pull_request | taken out |
      | With 1 line, 8 characters      | on: push         | put in    |

  Scenario: A write that empties a file says so
    When an agent asks to be allowed a call that:
      | puts in |  |
    Then the human reads under the call:
      | heading        | text | drawn as |
      | Writes nothing |      | put in   |

  Scenario: An edit that only takes out says so
    When an agent asks to be allowed a call that:
      | takes out | a |
      | puts in   |   |
    Then the human reads under the call:
      | heading                      | text | drawn as  |
      | Replaces 1 line, 1 character | a    | taken out |
      | With nothing                 |      | put in    |

  Scenario: Of a long text it says how much is not shown
    When an agent asks to be allowed a call that puts in 20000 times "a", and 12345 characters more
    Then the human reads under the call "Writes more than 1 line, 32,345 characters", with the note "These are the first 20,000 characters. 12,345 more are not shown."

  Scenario: Whatever else the call is made with stands under it too
    When an agent asks to be allowed a call that:
      | is made with | {\n  "replace_all": true\n} |
    Then the human reads under the call:
      | heading     | text                        | drawn as |
      | Called with | {\n  "replace_all": true\n} | neither  |

  Scenario: A call that its one line tells whole has nothing under it
    When an agent asks to be allowed a call that its one line tells whole
    Then there is nothing more to read under the call
    And the human is not told why Claude Code asks

  Scenario: Why Claude Code asks, and the path that it is about
    When an agent asks to be allowed a call that:
      | Claude Code asks because | It is outside the worktree. |
      | is about the path        | /etc/hosts                  |
    Then the human is told why Claude Code asks:
      | Claude Code asks because | It is outside the worktree. |
      | It is about the path     | /etc/hosts                  |
