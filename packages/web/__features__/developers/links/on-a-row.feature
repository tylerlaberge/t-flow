Feature: A row of the board has the links of its work

  T-Flow calls the links of GitHub, GitLab and Jira what people there do: "#412", "PR #441", "MR !34",
  "PAY-123". A row has room for three.

  Scenario: The links that an agent handed over open where they lead
    Given work whose agent is on the step "Implement"
    And its agent handed over "Built", with these links:
      | label         | link                                                   |
      | merge request | https://gitlab.com/acme/switchyard/-/merge_requests/34 |
      | ticket        | https://acme.atlassian.net/browse/PAY-123              |
    When the human opens the board
    Then the row of the work has these links:
      | link    | leads to                                               | says when pointed at                                           |
      | MR !34  | https://gitlab.com/acme/switchyard/-/merge_requests/34 | GitLab: https://gitlab.com/acme/switchyard/-/merge_requests/34 |
      | PAY-123 | https://acme.atlassian.net/browse/PAY-123              | Jira: https://acme.atlassian.net/browse/PAY-123                |
    And each link on that row opens in a tab of its own

  Scenario: A link is on the row as soon as it is handed over
    Given work whose agent is on the step "Implement"
    And the human is on the board
    And the row of the work has no links
    When its agent hands over "Built", with these links:
      | label  | link                                      |
      | ticket | https://acme.atlassian.net/browse/PAY-123 |
    Then the row of the work has these links:
      | link    | leads to                                  |
      | PAY-123 | https://acme.atlassian.net/browse/PAY-123 |

  Scenario: A link that a browser can make nothing of, though the server can, leaves the rest as it is
    # No browser takes a digit before a Hebrew letter in the name of a host.
    Given work whose agent is on the step "Implement"
    And its agent handed over "Built", with these links:
      | label        | link                                             |
      | the spec     | https://1א.dev/spec                              |
      | pull request | https://github.com/quietloop/switchyard/pull/441 |
    When the human opens the board
    Then the row of the work has these links:
      | link     | leads to                                         |
      | the spec | https://1א.dev/spec                              |
      | PR #441  | https://github.com/quietloop/switchyard/pull/441 |

  Rule: A row shows the first three links, and how many more there are

    Scenario: Of five links, the row shows three and "+2"
      Given work whose agent is on the step "Implement"
      And its agent handed over "Built", with the pull requests 441 to 445 of quietloop/switchyard
      When the human opens the board
      Then the row of the work shows the links "PR #441, PR #442, PR #443" and then "+2"

    Scenario: "+2" opens the work, with all of its links
      Given work whose agent is on the step "Implement"
      And its agent handed over "Built", with the pull requests 441 to 445 of quietloop/switchyard
      And the human is on the board
      When the human presses "+2" on the row of the work
      Then the page of the work is open
      And its details list these links:
        | PR #441 GitHub |
        | PR #442 GitHub |
        | PR #443 GitHub |
        | PR #444 GitHub |
        | PR #445 GitHub |

    Scenario Outline: The row of finished work has room for them in a window <width> wide
      Given a window that is <width> wide and 900 high
      And work whose agent is on the step "Run the code-review agent"
      And its agent handed over "Reviewed", with the pull requests 441 to 445 of quietloop/switchyard
      And the rest of the work was done
      And the human is on the board
      When the human unfolds "Done today"
      Then the row of the work under "Done today" shows the links "PR #441, PR #442, PR #443" and then "+2"
      And no words on that row are drawn over what stands beside them

      Examples:
        | width |
        | 1440  |
        | 1200  |
        | 1000  |
