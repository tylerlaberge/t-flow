Feature: Every row of the board says which flow its work follows

  Two flows may have stages of the same name, so the timeline of a row alone does not say which flow it is. The
  row has the name of the flow as well, beside an icon. Once the work is done it says which flow that followed.

  Rule: The flow is on the row in every section of the board

    Scenario: Of work that waits on the human, work in flight and work that was finished today
      Given the work "Rate-limit the events API" on the flow "GitHub issue"
      And the work came to the gate "Approve the plan"
      And the work "Fix timezone drift" on the flow "Hardened change"
      And the work was finished
      And the work "Bump Node to 22" on the flow "Quick fix"
      And the human is on the board
      When the human unfolds "Done today"
      Then these rows are on the board, each with the name of its flow:
        | section    | title                     | flow            |
        | Needs you  | Rate-limit the events API | GitHub issue    |
        | In flight  | Bump Node to 22           | Quick fix       |
        | Done today | Fix timezone drift        | Hardened change |

    Scenario: Of work that is on hold, since its repository is not trusted
      Given an agent at work on "Round half to even in the trial balance" in quietloop/ledger
      And the human moved the folder of quietloop/ledger to "moved/ledger", opened T-Flow there, and does not trust it there yet
      And the human has the board open, with T-Flow opened in "switchyard"
      Then these rows are on the board, each with the name of its flow:
        | section | title                                   | flow         |
        | On hold | Round half to even in the trial balance | GitHub issue |

    Scenario: Of work that was finished on an earlier day, which the human asks for under "Done today"
      Given the work "Fix timezone drift" on the flow "Quick fix"
      And the work was finished
      And the human opened the board on the day after
      When the human presses "show all" beside "Done today"
      Then these rows are on the board, each with the name of its flow:
        | section    | title              | flow      |
        | Done today | Fix timezone drift | Quick fix |

  Rule: It can be told from all else on the row

    Background:
      Given the work "Fix timezone drift" on the flow "Hardened change"
      And the work was finished
      And work "Move signing secrets" whose agent failed with "API error 529: overloaded."
      And work "Rate-limit the events API" that waits at the gate "Approve the plan"
      And the work "Bump Node to 22" on the flow "Quick fix"
      And the human is on the board

    Scenario: Pointed at, it says that the work follows the flow, or that it followed it
      When the human unfolds "Done today"
      Then the flow on each of these rows, when pointed at, says:
        | title              | says                              |
        | Bump Node to 22    | Follows the flow Quick fix        |
        | Fix timezone drift | Followed the flow Hardened change |

    Scenario: A screen reader says that it is the flow, and then its name
      When the human unfolds "Done today"
      Then a screen reader reads the flow on each of these rows as:
        | title              | icon | name            |
        | Bump Node to 22    | Flow | Quick fix       |
        | Fix timezone drift | Flow | Hardened change |

    Scenario: It looks the same whoever has the turn, since those colors say whose turn it is
      When the human unfolds "Done today"
      Then the flow has the same colors on each of these rows, and none of them is the cyan, the amber or the red of a turn:
        | Move signing secrets      |
        | Rate-limit the events API |
        | Bump Node to 22           |
        | Fix timezone drift        |

    Scenario: It is no link of its own: pressing it opens the work, as pressing the title does
      When the human presses the flow on the row "Bump Node to 22"
      Then the page of the work is open

    Scenario: Pressed with ⌘ or Ctrl held it opens the work in another tab, as the title does
      When the human presses the flow on the row "Bump Node to 22", with ⌘ or Ctrl held
      Then the page of the work is open in another tab, and the board is still open in this one

    Scenario: Pressed with the middle button it opens the work in another tab, as the title does
      When the human presses the flow on the row "Bump Node to 22" with the middle button
      Then the page of the work is open in another tab, and the board is still open in this one

    Scenario: A pointer that is dragged over it marks no words, as anywhere else on the row
      When the human drags the pointer over the flow on the row "Bump Node to 22", and has not let go
      Then no words of the board are marked

  Rule: It is the flow that the work was started with, whatever becomes of that in the flows file

    Background:
      Given these flows, each with a step of the agent's and then a gate:
        | flow          |
        | Quick fix     |
        | Planned first |
      And the work "Fix timezone drift" on the flow "Quick fix"
      And the work was finished
      And the work "Bump Node to 22" on the flow "Quick fix"

    Scenario: The flow was given another name
      Given the human gave the flow "Quick fix" the name "Small change" in the flows file
      And the human is on the board
      When the human unfolds "Done today"
      Then these rows are on the board, each with the name of its flow:
        | section    | title              | flow      |
        | In flight  | Bump Node to 22    | Quick fix |
        | Done today | Fix timezone drift | Quick fix |

    Scenario: The flow is gone, with the whole flows file
      Given the human deleted the flows file, and T-Flow has no flows any more
      And the human is on the board
      When the human unfolds "Done today"
      Then these rows are on the board, each with the name of its flow:
        | section    | title              | flow      |
        | In flight  | Bump Node to 22    | Quick fix |
        | Done today | Fix timezone drift | Quick fix |

  Rule: A name that is too long for its place can still be read in full

    Background:
      Given these flows, each with a step of the agent's and then a gate:
        | flow                                                                     |
        | Hardened change with a threat model and a load profile before it is live |
      And the work "Bump Node to 22" on the flow "Hardened change with a threat model and a load profile before it is live"

    Scenario Outline: Unfinished work shows all of it in a window <width> wide, on more than one line if need be
      Given a window that is <width> wide and 900 high
      When the human opens the board
      Then no part of the flow's name is cut off on the row "Bump Node to 22"

      Examples:
        | width |
        | 1440  |
        | 960   |
        | 390   |

    Scenario: Finished work keeps to one line, and says the whole name when pointed at
      Given the work was finished
      And the human is on the board
      When the human unfolds "Done today"
      Then the flow on each of these rows, when pointed at, says:
        | title           | says                                                                                       |
        | Bump Node to 22 | Followed the flow Hardened change with a threat model and a load profile before it is live |
      And all of the row "Bump Node to 22" is on one line

  Rule: A row of finished work has room for it beside the repository and the links

    Scenario Outline: With an issue and a pull request it is still one line in a window <width> wide
      Given a window that is <width> wide and 900 high
      And the default flow takes a link
      And work from the link "https://github.com/quietloop/switchyard/issues/412"
      And its agent gave the work the title "Rate-limit the events API"
      And the work came to the step "Run the code-review agent"
      And its agent handed over "Reviewed", with these links:
        | label        | link                                             |
        | pull request | https://github.com/quietloop/switchyard/pull/441 |
      And the rest of the work was done
      And the human is on the board
      When the human unfolds "Done today"
      Then these rows are on the board, each with the name of its flow:
        | section    | title                     | flow         |
        | Done today | Rate-limit the events API | GitHub issue |
      And the row "Rate-limit the events API" has these links:
        | link    |
        | #412    |
        | PR #441 |
      And all of the row "Rate-limit the events API" is on one line
      And under "Done today", each of these rows shows its repository, and no words on it are drawn over what stands beside them:
        | Rate-limit the events API |

      Examples:
        | width |
        | 1200  |
        | 1280  |
        | 1440  |

    Scenario Outline: Links with long names are drawn over nothing in a window <width> wide
      Given a window that is <width> wide and 900 high
      And work whose agent is on the step "Run the code-review agent"
      And its agent handed over "Reviewed", with these links:
        | label                                       | link                                |
        | How the events API is held to its limit     | https://docs.example.com/limits     |
        | What each plan may ask of it in one hour    | https://docs.example.com/plans      |
        | The load profile of the night of 12 January | https://docs.example.com/load/01-12 |
        | The checklist for the release               | https://docs.example.com/release    |
      And the rest of the work was done
      And the human is on the board
      When the human unfolds "Done today"
      Then under "Done today", each of these rows shows its repository, and no words on it are drawn over what stands beside them:
        | Rate-limit the events API per API key |

      Examples:
        | width |
        | 1200  |
        | 1440  |

    Scenario Outline: However many links stand beside it, the repository's own name is whole in a window <width> wide
      Given a window that is <width> wide and 900 high
      And the work "Encrypt the signing secrets at rest" on the flow "Hardened change"
      And the work came to the step "Implement"
      And its agent handed over "Done", with these links:
        | label              | link                                             |
        | ticket             | https://acme.atlassian.net/browse/PAY-123        |
        | pull request       | https://github.com/quietloop/switchyard/pull/391 |
        | How keys are moved | https://docs.example.com/keys                    |
      And the rest of the work was done
      And the human is on the board
      When the human unfolds "Done today"
      Then on the row "Encrypt the signing secrets at rest" no part of "switchyard" is cut off in the name of the repository, "quietloop/switchyard"
      And under "Done today", each of these rows shows its repository, and no words on it are drawn over what stands beside them:
        | Encrypt the signing secrets at rest |

      Examples:
        | width |
        | 1200  |
        | 1280  |
        | 1440  |

    Scenario Outline: In a window <width> wide too the name of a usual flow is whole
      Given a window that is <width> wide and 900 high
      And the work "Encrypt the signing secrets at rest" on the flow "Hardened change"
      And the work was finished
      And the human is on the board
      When the human unfolds "Done today"
      Then no part of the flow's name is cut off on the row "Encrypt the signing secrets at rest"

      Examples:
        | width |
        | 390   |
        | 720   |
        | 800   |
        | 959   |
        | 1199  |

    Scenario Outline: The smaller timeline keeps its marks apart, on a flow with a stage of three steps, in a window <width> wide
      Given a window that is <width> wide and 900 high
      And the work "Encrypt the signing secrets at rest" on the flow "Hardened change"
      And the work was finished
      And the work "Move signing secrets to envelope encryption" on the flow "Hardened change"
      And the human is on the board
      When the human unfolds "Done today"
      Then no two of the 12 marks on the timeline of each of these rows lie over one another:
        | Encrypt the signing secrets at rest         |
        | Move signing secrets to envelope encryption |

      Examples:
        | width |
        | 1200  |
        | 1280  |
        | 1440  |

    Scenario: The timeline of a long flow goes under the rest, with every step of it in view
      Given the flow "Twelve stages" of 12 stages, each with a step of the agent's and then a gate
      And the work "Hold the events API to a limit" on the flow "Twelve stages"
      And the work was finished
      And the human is on the board
      When the human unfolds "Done today"
      Then these rows are on the board, each with the name of its flow:
        | section    | title                          | flow          |
        | Done today | Hold the events API to a limit | Twelve stages |
      And all 24 steps of that timeline are in view
      And the timeline of the row "Hold the events API to a limit" is under its title, its flow and its repository

  Rule: The row of finished work stays as it was drawn

    Scenario: On a flow so long that its timeline is under the rest, while the clock of other work goes on
      Given the flow "Twelve stages" of 12 stages, each with a step of the agent's and then a gate
      And the work "Hold the events API to a limit" on the flow "Twelve stages"
      And the work was finished
      And the work "Bump Node to 22" on the flow "Twelve stages"
      And the human is on the board
      And the human unfolds "Done today"
      When the clock of the row "Bump Node to 22" goes on 2 times
      Then nothing of the row "Hold the events API to a limit" was changed meanwhile
