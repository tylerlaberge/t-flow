Feature: The status bar shows how much of the Claude plan is used

  Agents count against two limits: one for every five hours, and one for the week.

  Scenario: Each limit has how much of it is used, and when it resets
    Given Claude said that this much of the plan is used:
      | limit  | used | resets in |
      | 5-hour | 28%  | 3h 00m    |
      | weekly | 40%  | 1d 15h    |
    When the human opens the board
    Then the status bar shows these limits of the plan:
      | limit        | it says                   | it is read out as          |
      | 5-hour limit | 5h 28% resets in 3h 00m   | 28% used, resets in 3h 00m |
      | Weekly limit | week 40% resets in 1d 15h | 40% used, resets in 1d 15h |

  Scenario: They move by themselves while the page is open
    Given Claude said that this much of the plan is used:
      | limit  | used | resets in |
      | 5-hour | 28%  | 3h 00m    |
      | weekly | 40%  | 1d 15h    |
    And the human is on the board
    When Claude says that this much of the plan is used:
      | limit  | used | resets in |
      | 5-hour | 31%  | 3h 00m    |
      | weekly | 41%  | 1d 15h    |
    Then the status bar shows these limits of the plan:
      | limit        | it says                   | it is read out as          |
      | 5-hour limit | 5h 31% resets in 3h 00m   | 31% used, resets in 3h 00m |
      | Weekly limit | week 41% resets in 1d 15h | 41% used, resets in 1d 15h |

  Scenario: Both fit in a narrow window
    Given a window that is 1000 wide and 800 high
    And Claude said that this much of the plan is used:
      | limit  | used | resets in |
      | 5-hour | 28%  | 3h 00m    |
      | weekly | 40%  | 1d 15h    |
    When the human opens the board
    Then both limits are wholly in view
    And the page does not scroll sideways

  Rule: They are on every view

    Background:
      Given Claude said that this much of the plan is used:
        | limit  | used | resets in |
        | 5-hour | 28%  | 3h 00m    |

    Scenario: On the page of a piece of work
      Given an agent at work on "Rate-limit the events API"
      When the human opens the page of the work
      Then the status bar shows these limits of the plan:
        | limit        | it says                 | it is read out as          |
        | 5-hour limit | 5h 28% resets in 3h 00m | 28% used, resets in 3h 00m |

    Scenario: On the flows
      When the human opens the Flows view
      Then the status bar shows these limits of the plan:
        | limit        | it says                 | it is read out as          |
        | 5-hour limit | 5h 28% resets in 3h 00m | 28% used, resets in 3h 00m |

  Rule: The human is warned before a limit is reached, and told when it is

    Scenario: From three quarters on a limit runs low
      Given Claude said that this much of the plan is used:
        | limit  | used | resets in |
        | 5-hour | 75%  | 2h 00m    |
        | weekly | 74%  | 1d 15h    |
      When the human opens the board
      Then the status bar shows these limits of the plan:
        | limit        | it says                   | it is read out as                       |
        | 5-hour limit | 5h 75% resets in 2h 00m   | 75% used, running low, resets in 2h 00m |
        | Weekly limit | week 74% resets in 1d 15h | 74% used, resets in 1d 15h              |

    Scenario: A limit that is reached says so in place of how much is used
      Given Claude said that this much of the plan is used:
        | limit  | used | resets in |
        | 5-hour | 100% | 42m       |
        | weekly | 60%  | 1d 15h    |
      When the human opens the board
      Then the status bar shows these limits of the plan:
        | limit        | it says                        | it is read out as                       |
        | 5-hour limit | 5h limit reached resets in 42m | 100% used, limit reached, resets in 42m |
        | Weekly limit | week 60% resets in 1d 15h      | 60% used, resets in 1d 15h              |

  Rule: What is not known is not shown

    Scenario: One limit is there alone when Claude knows only that one
      Given Claude said that this much of the plan is used:
        | limit  | used | resets in |
        | weekly | 40%  | 1d 15h    |
      When the human opens the board
      Then the status bar shows these limits of the plan:
        | limit        | it says                   | it is read out as          |
        | Weekly limit | week 40% resets in 1d 15h | 40% used, resets in 1d 15h |

    Scenario: Both go when there is no plan any more, as with an API key
      Given Claude said that this much of the plan is used:
        | limit  | used | resets in |
        | 5-hour | 28%  | 3h 00m    |
        | weekly | 40%  | 1d 15h    |
      And the human is on the board
      And both limits are wholly in view
      When Claude says that there is no plan
      Then the status bar shows no limit of the plan

    Scenario: Neither is shown while the link to T-Flow is lost, since they may have moved
      Given Claude said that this much of the plan is used:
        | limit  | used | resets in |
        | 5-hour | 28%  | 3h 00m    |
        | weekly | 40%  | 1d 15h    |
      And the human is on the board
      And both limits are wholly in view
      When T-Flow stops
      Then the status bar says "LINK LOST", and names no permissions
      And the status bar shows no limit of the plan
