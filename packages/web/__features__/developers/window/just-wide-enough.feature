Feature: Where a window is just wide enough for something, everything still has room

  At some widths the app says more than in a window that is one pixel narrower: the words of the top bar, the
  name of T-Flow, the second pane. Each scenario here gives the window the widths where that begins, one after
  the other.

  Background:
    Given a window of each of these widths, both 800 and 600 high:
      | 479 | 480 | 599 | 600 | 719 | 720 | 799 | 800 | 959 | 960 | 1099 | 1100 | 1199 | 1200 | 1279 | 1280 |

  Scenario: The bars, with all that they can hold and 16 agents at once
    Given only 1 command that begins with "check all" may run at once
    And there is room for 16 agents at once
    And work "Bump Node to 22" whose agent is paused
    And work "Rate-limit the events API" that waits at the gate "Approve the plan"
    And an agent runs "check all unit", and another waits to run "check all types"
    And Claude said that 28% of the 5-hour limit is used, and 40% of the weekly one
    And quietloop/ledger is on the board too, and not trusted yet
    And the human has the board open, with T-Flow opened in "ledger"
    When the human leaves the question of trust for later
    Then each of these buttons is wholly in view:
      | Not trusted yet |
      | Resume all      |
      | Pause all       |
      | 1 needs you     |
      | Add work        |
    And at each size every control of the page can be reached
    And at each size neither the page nor what is open on it scrolls sideways
    And at each size no words lie over other words

  Scenario: The page of a piece of work, with a question of the agent's
    Given work whose agent is on the step "Implement"
    And that agent asks "Stream it, or build it in memory?", to be answered with "Stream" or "In memory"
    When the human opens the page of the work
    Then at each size every control of the page can be reached
    And at each size neither the page nor what is open on it scrolls sideways
    And at each size no words lie over other words
