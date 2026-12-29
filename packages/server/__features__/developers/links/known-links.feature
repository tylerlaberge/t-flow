Feature: T-Flow knows the links of GitHub, GitLab and Jira by their address

  T-Flow tells from the address alone what a link leads to, and calls it what people there do. It
  reads nothing behind it. An issue is a "ticket", and a pull or a merge request a "change".

  Scenario Outline: <what> is called "<name>"
    When T-Flow is asked about the link "<link>"
    Then it is a <kind> on <site>, called "<name>"
    And the link is kept as "<link>"

    Examples:
      | what                                  | link                                                            | kind   | site   | name    |
      | An issue on GitHub                    | https://github.com/quietloop/switchyard/issues/412              | ticket | github | #412    |
      | A pull request on GitHub              | https://github.com/quietloop/switchyard/pull/441                | change | github | PR #441 |
      | An issue on GitLab                    | https://gitlab.com/acme/switchyard/-/issues/12                  | ticket | gitlab | #12     |
      | An issue at GitLab's newer address    | https://gitlab.com/acme/switchyard/-/work_items/12              | ticket | gitlab | #12     |
      | A merge request in a group of a group | https://gitlab.com/acme/platform/switchyard/-/merge_requests/34 | change | gitlab | MR !34  |
      | An issue on a GitLab of your own      | https://git.acme.dev/platform/switchyard/-/issues/12            | ticket | gitlab | #12     |
      | A ticket in Jira                      | https://acme.atlassian.net/browse/PAY-123                       | ticket | jira   | PAY-123 |
      | A ticket in a Jira of your own        | http://jira.acme.internal/browse/PAY-123                        | ticket | jira   | PAY-123 |
      | A ticket in a Jira in a folder        | https://acme.dev/jira/browse/PAY-123                            | ticket | jira   | PAY-123 |

  Rule: However it is written, and to whatever part, a link is kept as the plain link to the whole

    Scenario Outline: On GitHub: <what>
      When T-Flow is asked about the link "<link>"
      Then it is a <kind> on github, called "<name>"
      And the link is kept as "<kept>"

      Examples:
        | what                         | link                                                               | kind   | name    | kept                                               |
        | a comment on an issue        | https://github.com/quietloop/switchyard/issues/412#issuecomment-99 | ticket | #412    | https://github.com/quietloop/switchyard/issues/412 |
        | the files of a pull request  | https://github.com/quietloop/switchyard/pull/441/files             | change | PR #441 | https://github.com/quietloop/switchyard/pull/441   |
        | written in capitals, and a / | HTTPS://GitHub.com/quietloop/switchyard/issues/412/                | ticket | #412    | https://github.com/quietloop/switchyard/issues/412 |

    Scenario Outline: On GitLab: <what>
      When T-Flow is asked about the link "<link>"
      Then it is a <kind> on gitlab, called "<name>"
      And the link is kept as "<kept>"

      Examples:
        | what                               | link                                                                     | kind   | name   | kept                                                         |
        | a comment on an issue              | https://gitlab.com/acme/switchyard/-/issues/12#note_99                   | ticket | #12    | https://gitlab.com/acme/switchyard/-/issues/12               |
        | the changes of a merge request     | https://gitlab.com/acme/switchyard/-/merge_requests/34/diffs             | change | MR !34 | https://gitlab.com/acme/switchyard/-/merge_requests/34       |
        | its own port and folder, both kept | http://dev.acme.internal:8080/gitlab/web/-/merge_requests/34/diffs?tab=1 | change | MR !34 | http://dev.acme.internal:8080/gitlab/web/-/merge_requests/34 |

    Scenario Outline: In Jira: <what>
      When T-Flow is asked about the link "<link>"
      Then it is a ticket on jira, called "PAY-123"
      And the link is kept as "<kept>"

      Examples:
        | what                             | link                                                                                 | kept                                      |
        | a ticket that is open on a board | https://acme.atlassian.net/jira/software/projects/PAY/boards/1?selectedIssue=PAY-123 | https://acme.atlassian.net/browse/PAY-123 |
        | a comment on a ticket            | https://acme.atlassian.net/browse/PAY-123?focusedCommentId=10001                     | https://acme.atlassian.net/browse/PAY-123 |
        | a board of a Jira in a folder    | https://acme.dev/jira/secure/RapidBoard.jspa?rapidView=7&selectedIssue=PAY-123       | https://acme.dev/jira/browse/PAY-123      |
        | a project of a Jira in a folder  | https://acme.dev/jira/projects/PAY/issues?selectedIssue=PAY-123                      | https://acme.dev/jira/browse/PAY-123      |
        | a project of a Jira of your own  | https://jira.acme.dev/projects/PAY/issues?selectedIssue=PAY-123                      | https://jira.acme.dev/browse/PAY-123      |
