Feature: The head of the page says which work it is, and how it stands

  Scenario Outline: It has the title of the work, and says whose turn it is
    Given an agent at work on "Rate-limit the events API per API key"
    And work "CSV export for the delivery log" that waits at the gate "Approve the plan"
    When the human opens the page of "<title>"
    Then the heading of the page is "<title>"
    And the head of the page says "<turn>"

    Examples:
      | title                                 | turn      |
      | Rate-limit the events API per API key | Agent     |
      | CSV export for the delivery log       | Your turn |

  Scenario: The tab of the browser has the title of the work
    Given an agent at work on "Rate-limit the events API per API key"
    When the human opens the page of the work
    Then the tab of the browser is titled "Rate-limit the events API per API key — T-Flow"

  Scenario: The issue that the work came from is linked
    Given the default flow takes a link
    And work from the link "https://github.com/quietloop/switchyard/issues/412"
    When the human opens the page of the work
    Then the head of the page has these links:
      | #412 |
    And the link "#412" in the head of the page leads to "https://github.com/quietloop/switchyard/issues/412"

  Scenario: Work that was described has no link
    Given an agent at work on "Bump Node to 22"
    When the human opens the page of the work
    Then the head of the page has no links

  Scenario: The pull request is linked as soon as the agent hands it over
    Given work whose agent is on the step "Write the tests first"
    And the human is on the page of the work
    And the head of the page has no links
    When its agent hands over this:
      | title | Tests first: 9 tests in 2 files                                      |
      | link  | draft pull request: https://github.com/quietloop/switchyard/pull/449 |
    Then the head of the page has these links:
      | PR #449 |
    And the link "PR #449" in the head of the page leads to "https://github.com/quietloop/switchyard/pull/449"

  Scenario: The branch is there to be copied
    Given an agent at work on "Bump Node to 22"
    And the human is on the page of the work
    And the human lets the page use the clipboard
    When the human presses the branch in the head of the page
    Then the head of the page shows the branch "tf/bump-node-to-22"
    And the clipboard has "tf/bump-node-to-22"

  Rule: From the second cycle on it says which cycle the work is on

    Scenario: In the first cycle there is nothing to say
      Given work that waits at the gate "Approve the plan"
      When the human opens the page of the work
      Then the head of the page names no cycle

    Scenario: The cycle leads into the history of the work
      Given work that waits at the gate "Approve the plan"
      And the human asked for changes with the note "Use a token bucket."
      And the human is on the page of the work
      And the head of the page shows "Cycle 2"
      When the human presses "Cycle 2" in the head of the page
      Then the tab "History" is open

  Rule: The human holds the agent from there, and lets it go on

    Scenario: The human pauses it
      Given work whose agent is on the step "Implement"
      And the human is on the page of the work
      When the human presses "Pause" in the head of the page
      Then the head of the page says "Paused"
      And the work is paused on the step "Implement"

    Scenario: The human resumes it
      Given work whose agent is on the step "Implement"
      And that agent is paused
      And the human is on the page of the work
      When the human presses "Resume" in the head of the page
      Then the head of the page says "Agent"
      And the work is on the step "Implement", in cycle 1, with its agent working
