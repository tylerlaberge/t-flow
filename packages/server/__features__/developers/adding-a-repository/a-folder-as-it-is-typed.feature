Feature: A folder that the human types into the app is read as a shell would read it

  No shell has read what is typed there. Here the home of the human is /home/dana,
  and {U+0000} is the character that ends a path for the system.

  Scenario Outline: "<typed>" is <whole>
    When the human types the folder "<typed>" into the app
    Then T-Flow takes it for "<whole>"

    Examples:
      | typed          | whole                  |
      | /code/ledger   | /code/ledger           |
      | ~/code/ledger  | /home/dana/code/ledger |
      | ~              | /home/dana             |
      | /code/~/ledger | /code/~/ledger         |

  Scenario Outline: What could be any folder, or none, is refused: <what>
    When the human types the folder "<typed>" into the app
    Then T-Flow does not take it, and says "Give the whole path of the folder, from / or from ~/."

    Examples:
      | what                              | typed                |
      | nothing at all                    |                      |
      | a path from no beginning          | code/ledger          |
      | a path from this folder, wherever | ./ledger             |
      | the home of somebody else         | ~sam/ledger          |
      | a variable of a shell             | $HOME/ledger         |
      | a path that ends in the middle    | /code/led{U+0000}ger |
