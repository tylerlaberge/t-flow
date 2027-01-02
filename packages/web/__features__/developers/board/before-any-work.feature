Feature: Before there is any work, the board says how to begin

  Scenario: It says that there is nothing to do yet, and what comes next
    When the human opens the board
    Then the page has the heading "The line is clear."
    And the page says "Hand an agent a piece of work. It runs your flow one stage at a time, and stops at every gate until you say go."
    And the page has the button "Add work"

  Scenario: "See your flows" leads to the Flows view
    Given the human is on the board
    When the human follows the link "See your flows"
    Then the page has the address "/flows", the title "Flows — T-Flow" and the heading "Flows"

  Scenario: It draws the flow that the work would follow, and says where flows are kept
    When the human opens the board
    Then the board draws the default flow "GitHub issue", of "5 stages · 4 gates"
    And the page says "Flows live in ~/.t-flow/flows.yaml"

  # The scenario has puppets for agents, which the first check names.
  Scenario: It shows the checks that T-Flow made as it started
    When the human opens the board
    Then the board shows these checks, in this order:
      | puppet agents, driven by tests |
      | git worktrees ready            |
      | up to 4 agents at once         |

  Scenario: A repository that had no commits is ready once it has one, with no restart of T-Flow
    Given the repository has no commits yet
    And the human is on the board
    And the board shows these checks, in this order:
      | puppet agents, driven by tests                       |
      | git worktrees need a first commit in this repository |
      | up to 4 agents at once                               |
    And the human made a first commit
    When the human loads the page again
    Then the board shows these checks, in this order:
      | puppet agents, driven by tests |
      | git worktrees ready            |
      | up to 4 agents at once         |

  Scenario: The first piece of work takes the place of all this, with no need to load the page again
    Given the human is on the board
    And the page has the heading "The line is clear."
    When the work "Rate-limit the events API per API key" is added
    Then "In flight" has the row "Rate-limit the events API per API key", which says "Agent"
    And the page has no heading "The line is clear."
