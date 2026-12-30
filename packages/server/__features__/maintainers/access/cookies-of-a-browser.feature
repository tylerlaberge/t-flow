Feature: T-Flow finds its key among the cookies of a browser

  All ports of localhost share their cookies. So the cookie that holds the key is named for the port, and a
  browser may show those of other servers with it.

  Scenario Outline: On port 4317, <what>
    When a browser shows T-Flow on port 4317 the cookies "<cookies>"
    Then these are taken for keys, in this order: "<keys>"

    Examples:
      | what                                   | cookies                                                                         | keys         |
      | that of the port alone is a key        | theme=dark; t-flow-key-43170=longer; t-flow-key-4317=mine; t-flow-key-431=short | mine         |
      | one that another server set hides none | t-flow-key-4317=theirs; t-flow-key-4317=mine                                    | theirs, mine |
      | an empty text shows none               |                                                                                 |              |

  Scenario: A browser that shows no cookies shows no key
    When a browser shows T-Flow on port 4317 no cookies
    Then these are taken for keys, in this order: ""
