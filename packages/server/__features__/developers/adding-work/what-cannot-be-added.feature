Feature: Work that cannot be done as it is asked for is refused, and nothing is added

  Scenario Outline: <what> is refused
    When the human adds work with <given>
    Then the request is refused with status 400 and the code "<code>"
    And there is no work on the board

    Examples:
      | what                     | given                            | code           |
      | Work with nothing to do  | neither a link nor a description | invalid_input  |
      | A description of spaces  | a description of spaces          | invalid_input  |
      | A link and a description | both a link and a description    | invalid_input  |
      | A file that is not there | a file that was never uploaded   | unknown_upload |
      | A flow that is not there | a flow that is not configured    | unknown_flow   |
