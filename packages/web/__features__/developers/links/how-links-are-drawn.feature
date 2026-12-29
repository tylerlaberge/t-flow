Feature: Each link of a piece of work is drawn as what it is

  Rule: A link says what it is called and where it leads

    Scenario Outline: "<name>": <why>
      When the app draws the link "<name>" to "<address>", which is a <kind> on <site>
      Then it has the icon "<icon>", and "<beside>" beside its name
      And it is called "<name>", leads to "<address>", and says "<pointed at>" when pointed at

      Examples:
        | name       | why                          | kind   | site          | address                                   | icon  | beside     | pointed at                                      |
        | PAY-123    | its site is beside it        | ticket | jira          | https://acme.atlassian.net/browse/PAY-123 | issue | Jira       | Jira: https://acme.atlassian.net/browse/PAY-123 |
        | linear.app | its name is its host already | page   | no known site | https://linear.app/acme/issue/ENG-42      | link  | nothing    | https://linear.app/acme/issue/ENG-42            |
        | preview    | its host is beside it        | page   | no known site | https://linear.app/acme/issue/ENG-42      | link  | linear.app | https://linear.app/acme/issue/ENG-42            |

  Rule: There is room for three links, and the rest are counted

    Scenario Outline: Of <count> links, <what>
      Given work with the links "<links>"
      Then the links there is room for are "<shown>"
      And the rest is written as "<rest>", and read out as "<read out>"
      And the links in its details are "<links>"

      Examples:
        | count | what            | links                               | shown                 | rest    | read out     |
        | three | all are shown   | PAY-123, PR #1, PR #2               | PAY-123, PR #1, PR #2 | nothing | nothing      |
        | four  | one is counted  | PAY-123, PR #1, PR #2, linear.app   | PAY-123, PR #1, PR #2 | +1      | 1 more link  |
        | five  | two are counted | PAY-123, PR #1, PR #2, PR #3, PR #4 | PAY-123, PR #1, PR #2 | +2      | 2 more links |

    Scenario: The pull and merge requests are the links to open at a step such as Merge
      Given work with the links "PAY-123, PR #1, linear.app, PR #2"
      Then the links to open at a step such as Merge are "PR #1, PR #2"

  Rule: The ticket that work came from stands beside its title

    Where work is told of in a line, as in the list of what waits on the human, its title alone may not
    say which ticket it is.

    Scenario Outline: "<title>", which came from <source>: <why>
      Given work "<title>" that came from "<source>", and whose agent handed over "PR #441"
      Then "<beside>" stands beside its title
      And the link that it was started from is "<link>"

      Examples:
        | title                  | source        | why                             | beside  | link       |
        | Refund a payment twice | PAY-123       | the ticket, and not the request | PAY-123 | PAY-123    |
        | PAY-123                | PAY-123       | the title says it already       | nothing | PAY-123    |
        | Fix the login          | linear.app    | a page is no ticket             | nothing | linear.app |
        | Bump Node to 22        | a description | there is no ticket              | nothing | nothing    |
