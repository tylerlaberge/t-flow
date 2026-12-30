Feature: A recording is sent in parts, as its player asks for them

  A player does not fetch a recording whole. It asks for a part at a time, so that the human can jump to any
  moment of it. The recording here is of 6,000 bytes, which are counted from 0.

  Background:
    Given work whose agent is on the step "Implement"
    And the human attached the file "dlq-replay-selected.webm"

  Scenario Outline: A player that asks for <what> gets the bytes <first> to <last>
    When a player asks for "<range>" of the file "dlq-replay-selected.webm"
    Then the bytes <first> to <last> are sent, and the player is told that they are of 6000

    Examples:
      | what                      | range           | first | last |
      | the bytes 100 to 199      | bytes=100-199   | 100   | 199  |
      | all from the byte 5900 on | bytes=5900-     | 5900  | 5999 |
      | the last 500              | bytes=-500      | 5500  | 5999 |
      | more than there is        | bytes=5900-9999 | 5900  | 5999 |

  Scenario: One that asks for a part past the end gets none
    When a player asks for "bytes=9000-9999" of the file "dlq-replay-selected.webm"
    Then the answer has the status 416

  Scenario: One that asks for no part gets the whole recording
    When the file "dlq-replay-selected.webm" is fetched
    Then the whole file is sent, as "video/webm"

  Scenario: One that asks for several parts at once gets the whole recording
    When a player asks for "bytes=0-1,5-6" of the file "dlq-replay-selected.webm"
    Then the whole file is sent, as "video/webm"
