Feature: Any other link to a web page will do, and is a page

  Scenario: A page is called by its host, and its link is kept as it was given
    When T-Flow is asked about the link "https://linear.app/acme/issue/ENG-42/fix-login?view=board#top"
    Then it is a page on no site that T-Flow knows, called "linear.app"
    And the link is kept as "https://linear.app/acme/issue/ENG-42/fix-login?view=board#top"

  Scenario: What T-Flow does not know on a site that it does know is a page too
    When T-Flow is asked about the link "https://github.com/quietloop/switchyard/discussions/7"
    Then it is a page on no site that T-Flow knows, called "github.com"

  Rule: What only looks like an issue, a request or a ticket is a page

    Scenario Outline: On GitHub: <what>
      When T-Flow looks at the address "<link>"
      Then it is a page on no site that T-Flow knows, called "<host>"
      And the link is kept as "<link>"

      Examples:
        | what                            | link                                                            | host                    |
        | the repository itself           | https://github.com/quietloop/switchyard                         | github.com              |
        | the list of its issues          | https://github.com/quietloop/switchyard/issues                  | github.com              |
        | the form for a new issue        | https://github.com/quietloop/switchyard/issues/new              | github.com              |
        | "pulls" where "pull" belongs    | https://github.com/quietloop/switchyard/pulls/441               | github.com              |
        | a number with letters after it  | https://github.com/quietloop/switchyard/issues/412abc           | github.com              |
        | a host that only begins like it | https://github.com.evil.example/quietloop/switchyard/issues/412 | github.com.evil.example |
        | a user name that looks like it  | https://github.com@evil.example/quietloop/switchyard/issues/412 | evil.example            |

    Scenario Outline: On GitLab: <what>
      When T-Flow looks at the address "<link>"
      Then it is a page on no site that T-Flow knows, called "gitlab.com"
      And the link is kept as "<link>"

      Examples:
        | what                           | link                                              |
        | the list of issues             | https://gitlab.com/acme/switchyard/-/issues       |
        | a pipeline                     | https://gitlab.com/acme/switchyard/-/pipelines/99 |
        | a number with letters after it | https://gitlab.com/acme/switchyard/-/issues/12abc |

    Scenario Outline: As if in Jira: <what>
      When T-Flow looks at the address "<link>"
      Then it is a page on no site that T-Flow knows, called "<host>"
      And the link is kept as "<link>"

      Examples:
        | what                               | link                                                             | host               |
        | a project, and no number           | https://acme.atlassian.net/browse/PAY                            | acme.atlassian.net |
        | a page of a shop, in small letters | https://shop.example/browse/shoes-12                             | shop.example       |
        | a file in a folder on GitHub       | https://github.com/quietloop/switchyard/blob/main/browse/PAY-123 | github.com         |
        | markup in place of a ticket        | https://acme.dev/projects/PAY?selectedIssue=<b>PAY-1</b>         | acme.dev           |
        | a tracker that is not Jira's       | https://acme.dev/our/own/tracker?selectedIssue=PAY-123           | acme.dev           |
