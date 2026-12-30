Feature: Work gathers the links that its agent hands over

  An agent hands over links with a step: a pull request, a ticket for what is left, a preview. Work has
  any number of them. What to link is for the flow to say.

  Scenario: Three pull requests are linked as well as one
    Given work whose agent is on the step "Implement"
    When its agent hands over "Built in three parts", with these links:
      | label        | link                                             |
      | pull request | https://github.com/quietloop/switchyard/pull/441 |
      | pull request | https://github.com/quietloop/switchyard/pull/442 |
      | pull request | https://github.com/quietloop/switchyard/pull/443 |
    Then the links of the work are:
      | name    |
      | PR #441 |
      | PR #442 |
      | PR #443 |

  Scenario: They may be of any kind and any site, and there may be many
    Given work whose agent is on the step "Implement"
    When its agent hands over "Built, with what is left in tickets", with these links:
      | label         | link                                                   |
      | merge request | https://gitlab.com/acme/switchyard/-/merge_requests/34 |
      | follow-up     | https://github.com/quietloop/switchyard/issues/451     |
      | follow-up     | https://acme.atlassian.net/browse/PAY-124              |
      | follow-up     | https://acme.atlassian.net/browse/PAY-125              |
      | follow-up     | https://acme.atlassian.net/browse/PAY-126              |
      | follow-up     | https://acme.atlassian.net/browse/PAY-127              |
      | follow-up     | https://acme.atlassian.net/browse/PAY-128              |
      | preview       | https://preview.acme.dev/rate-limit                    |
    Then the links of the work are:
      | name    | kind   |
      | MR !34  | change |
      | #451    | ticket |
      | PAY-124 | ticket |
      | PAY-125 | ticket |
      | PAY-126 | ticket |
      | PAY-127 | ticket |
      | PAY-128 | ticket |
      | preview | page   |

  Scenario: They come after those of an earlier step
    Given work whose agent is on the step "Write the tests first"
    And its agent handed over "Tests first", with these links:
      | label        | link                                             |
      | pull request | https://github.com/quietloop/switchyard/pull/441 |
    And the work came to the step "Implement"
    When its agent hands over "Built", with these links:
      | label        | link                                             |
      | pull request | https://github.com/quietloop/switchyard/pull/442 |
    Then the links of the work are:
      | name    |
      | PR #441 |
      | PR #442 |

  Scenario: They come after the issue that the work came from
    Given the default flow takes a link
    And work from the link "https://github.com/quietloop/switchyard/issues/412"
    And the work came to the step "Implement"
    When its agent hands over "Built", with these links:
      | label        | link                                             |
      | pull request | https://github.com/quietloop/switchyard/pull/441 |
      | pull request | https://github.com/quietloop/switchyard/pull/442 |
    Then the links of the work are:
      | name    |
      | #412    |
      | PR #441 |
      | PR #442 |

  Scenario: One that is linked again is there once, in the place it had
    Given work whose agent is on the step "Write the tests first"
    And its agent handed over "Tests first", with these links:
      | label        | link                                             |
      | pull request | https://github.com/quietloop/switchyard/pull/443 |
      | pull request | https://github.com/quietloop/switchyard/pull/442 |
    And the work came to the step "Implement"
    When its agent hands over "Built", with these links:
      | label    | link                                                   |
      | the diff | https://github.com/quietloop/switchyard/pull/443/files |
    Then the links of the work are:
      | name    |
      | PR #443 |
      | PR #442 |

  Scenario: One that is not to a web page is left out
    Given work whose agent is on the step "Implement"
    When its agent hands over "Built", with these links:
      | label        | link                                             |
      | report       | file:///tmp/report.html                          |
      | pull request | https://github.com/quietloop/switchyard/pull/442 |
    Then the links of the work are:
      | name    |
      | PR #442 |

  Scenario: They are kept when the server restarts
    Given work whose agent is on the step "Implement"
    And its agent handed over "Built", with these links:
      | label        | link                                             |
      | pull request | https://github.com/quietloop/switchyard/pull/441 |
      | pull request | https://github.com/quietloop/switchyard/pull/442 |
    When T-Flow restarts
    Then the links of the work are:
      | name    | kind   | site   | url                                              |
      | PR #441 | change | github | https://github.com/quietloop/switchyard/pull/441 |
      | PR #442 | change | github | https://github.com/quietloop/switchyard/pull/442 |

  Rule: A page is called by the label that the agent gave it

    Scenario Outline: <what>
      Given work whose agent is on the step "Implement"
      When its agent hands over the link "<link>", with the label <label>
      Then the links of the work are:
        | name   |
        | <name> |

      Examples:
        | what                              | link                                             | label                    | name           |
        | The label is put in one line      | http://localhost:3000/preview                    | " The\n preview "        | The preview    |
        | A blank label gives way to a host | http://localhost:3000/preview                    | "  "                     | localhost:3000 |
        | A pull request keeps its own name | https://github.com/quietloop/switchyard/pull/441 | "merged, nothing to see" | PR #441        |

    Scenario: A label of 200 characters is cut to 60, the last of them "…"
      Given work whose agent is on the step "Implement"
      When its agent hands over the link "http://localhost:3000/preview", with a label of 200 times "x"
      Then the one link of the work is called 59 times "x", and then "…"
