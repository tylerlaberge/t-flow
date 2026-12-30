Feature: The board has what is used of the Claude plan, for every agent counts against it

  Scenario: It has how much of each limit is used, and when that resets
    When Claude says that this much of the plan is used:
      | limit  | used | resets at                |
      | 5-hour | 28%  | 2026-12-28T05:40:00.000Z |
      | weekly | 40%  | 2026-12-29T18:00:00.000Z |
    Then the board has this of the plan:
      | limit  | used | resets at                |
      | 5-hour | 28%  | 2026-12-28T05:40:00.000Z |
      | weekly | 40%  | 2026-12-29T18:00:00.000Z |

  Scenario: The app is told as soon as it moves
    Given the app listens to what changes
    When Claude says that this much of the plan is used:
      | limit  | used | resets at                |
      | 5-hour | 28%  | 2026-12-28T05:40:00.000Z |
      | weekly | 40%  | 2026-12-29T18:00:00.000Z |
    Then the app is told this of the plan:
      | limit  | used | resets at                |
      | 5-hour | 28%  | 2026-12-28T05:40:00.000Z |
      | weekly | 40%  | 2026-12-29T18:00:00.000Z |

  Scenario: One limit is there without the other
    When Claude says that this much of the plan is used:
      | limit  | used | resets at                |
      | weekly | 40%  | 2026-12-29T18:00:00.000Z |
    Then the board has this of the plan:
      | limit  | used | resets at                |
      | weekly | 40%  | 2026-12-29T18:00:00.000Z |

  Scenario: Without a plan, as with an API key, it has nothing of one
    Given an agent at work on "Rate-limit the events API"
    Then the board has nothing of the plan
