Feature: The page of a piece of work has all of its links

  Scenario: The head of the page has the first three, and opens the details for the rest
    Given work whose agent is on the step "Implement"
    And its agent handed over "Built", with these links:
      | label        | link                                             |
      | ticket       | https://acme.atlassian.net/browse/PAY-123        |
      | pull request | https://github.com/quietloop/switchyard/pull/441 |
      | pull request | https://github.com/quietloop/switchyard/pull/442 |
      | pull request | https://github.com/quietloop/switchyard/pull/443 |
    And the human is on the page of the work
    And the head of the page has these links:
      | PAY-123 |
      | PR #441 |
      | PR #442 |
    When the human presses "+1" beside those links
    Then its details list these links:
      | PAY-123 Jira   |
      | PR #441 GitHub |
      | PR #442 GitHub |
      | PR #443 GitHub |

  Scenario: The details list every link, with its name and its site
    Given work whose agent is on the step "Implement"
    And its agent handed over "Built", with these links:
      | label         | link                                                   |
      | pull request  | https://github.com/quietloop/switchyard/pull/441       |
      | merge request | https://gitlab.com/acme/switchyard/-/merge_requests/34 |
      | ticket        | https://acme.atlassian.net/browse/PAY-123              |
      | preview       | https://preview.acme.dev/refunds                       |
    When the human opens the details of the work
    Then its details list these links:
      | PR #441 GitHub           |
      | MR !34 GitLab            |
      | PAY-123 Jira             |
      | preview preview.acme.dev |
    And the link "PAY-123" in the details leads to "https://acme.atlassian.net/browse/PAY-123"

  Scenario: A step that is the human's alone has a button for each pull and merge request, and for nothing else
    Given work whose agent is on the step "Run the code-review agent"
    And its agent handed over "Reviewed", with these links:
      | label         | link                                                   |
      | ticket        | https://acme.atlassian.net/browse/PAY-123              |
      | pull request  | https://github.com/quietloop/switchyard/pull/441       |
      | pull request  | https://github.com/quietloop/switchyard/pull/442       |
      | merge request | https://gitlab.com/acme/switchyard/-/merge_requests/34 |
    And the work came to the gate "Merge"
    When the human opens the page of the work
    Then the step has these buttons that open a link:
      | Open PR #441 |
      | Open PR #442 |
      | Open MR !34  |
