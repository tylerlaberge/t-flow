Feature: The branch of a piece of work is named for its title

  Scenario Outline: "<title>" gets the branch <branch>
    When a piece of work with the title "<title>" gets its branch
    Then the branch is called "<branch>"

    Examples: Lower case and hyphens
      | title                                   | branch                                  |
      | Bump Node to 22 & fix the Docker build! | tf/bump-node-to-22-fix-the-docker-build |

    Examples: Work from a link, which has the link's name for a title at first
      | title                        | branch                          |
      | #412                         | tf/412                          |
      | PR #441                      | tf/pr-441                       |
      | PAY-123                      | tf/pay-123                      |
      | linear.app/acme/issue/ENG-42 | tf/linear-app-acme-issue-eng-42 |

    Examples: A title with no letter or digit in it
      | title | branch  |
      | ???   | tf/work |

  Scenario Outline: The name has at most 60 characters, <how>
    When a piece of work with the title "<title>" gets its branch
    Then the branch is called "<branch>"

    Examples:
      | how                             | title                                                                                           | branch                                                       |
      | and one of just 60 stays whole  | Rate-limit the events API per API key for every workspace                                       | tf/rate-limit-the-events-api-per-api-key-for-every-workspace |
      | and a longer one ends at a word | Endpoint health: mark an endpoint degraded after 5 consecutive failures and slow its deliveries | tf/endpoint-health-mark-an-endpoint-degraded-after-5         |

  Scenario Outline: A name that others have already gets a number after it: <how>
    Given <others> other branches that have the name of the title "<title>"
    When a piece of work with the title "<title>" gets its branch
    Then the branch is called "<branch>"

    Examples:
      | others | how                              | title                                                          | branch                                                  |
      | 1      | after one other                  | Bump Node to 22                                                | tf/bump-node-to-22-2                                    |
      | 11     | after eleven others              | Endpoint health: mark an endpoint degraded after 5 consecutive | tf/endpoint-health-mark-an-endpoint-degraded-after-5-12 |
      | 1      | a word goes where it has no room | Rate-limit the events API per API key for every workspace      | tf/rate-limit-the-events-api-per-api-key-for-every-2    |
