Feature: The human adds work from a link

  T-Flow does not follow the link: the agent reads it, and gives the work its title. Until then the work
  is called what the link is.

  Background:
    Given the default flow takes a link

  Scenario: The link is the first of the work's links
    When the human adds work from the link "https://acme.atlassian.net/browse/PAY-123"
    Then the work says that it came from the link "https://acme.atlassian.net/browse/PAY-123"
    And the links of the work are:
      | name    | kind   | site | url                                       |
      | PAY-123 | ticket | jira | https://acme.atlassian.net/browse/PAY-123 |

  Scenario Outline: From <what>, the work is called "<title>"
    When the human adds work from the link "<link>"
    Then the work is called "<title>"
    And the work is on the branch "<branch>"

    Examples:
      | what                 | link                                                 | title                        | branch                          |
      | a ticket             | https://acme.atlassian.net/browse/PAY-123            | PAY-123                      | tf/pay-123                      |
      | any other page       | https://linear.app/acme/issue/ENG-42                 | linear.app/acme/issue/ENG-42 | tf/linear-app-acme-issue-eng-42 |
      | the top of a site    | https://acme.dev/                                    | acme.dev                     | tf/acme-dev                     |
      | a link with a secret | https://dana:s3cret@wiki.acme.dev/spec?token=abc#top | wiki.acme.dev/spec           | tf/wiki-acme-dev-spec           |

  Scenario: The title is cut to 100 characters, the last of them "…"
    When the human adds work from the link "https://acme.dev/" with 300 times "a" after it
    Then the work is called "acme.dev/", 90 times "a" and "…"
