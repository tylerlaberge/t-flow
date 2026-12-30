Feature: The human can send a queued message now

  Beside a message that waits is a button that has the agent read it now, next to the one that takes it back.

  Rule: The command that the agent runs is stopped, and the message is in the session

    Background:
      Given work whose agent is on the step "Implement"
      And the human is on the page of the work
      And its agent started the tool call "Bash pnpm vitest run"
      And the human sent "Run only the replay tests." from the box
      And one message is shown as queued: "Run only the replay tests.", which "goes in after this tool call"

    Scenario: The human sees the command end as interrupted, and the agent has the message
      When the human presses "Stop and send now" beside the queued message "Run only the replay tests."
      Then the session shows "Run only the replay tests." as the human's message
      And the line of the tool call "Bash pnpm vitest run" ends with "interrupted"
      And no message is shown as queued
      And its agent has read these messages of the human:
        | Run only the replay tests. |

    Scenario: The other messages that wait go in with it
      Given the human sent "Cap a replay at 500 deliveries." from the box
      When the human presses "Stop and send now" beside the queued message "Cap a replay at 500 deliveries."
      Then the session shows "Run only the replay tests." as the human's message
      And the session shows "Cap a replay at 500 deliveries." as the human's message
      And no message is shown as queued
      And its agent has read these messages of the human:
        | Run only the replay tests.      |
        | Cap a replay at 500 deliveries. |

  Rule: The button says beforehand whether something is stopped

    Scenario Outline: Work that is <state>, where <runs>: "<button>"
      Given work that is <state>, where <runs>
      When the app shows a queued message of that work
      Then beside the message are the buttons "<button>" and "Take this message back"
      And the button "<button>" says of itself: "<says>"

      Examples:
        | state   | runs                                | button            | says                                                                                    |
        | working | the agent runs a command            | Stop and send now | Stop what it is doing now, its subagents too. It goes on with every message that waits. |
        | working | the agent waits for a subagent      | Stop and send now | Stop what it is doing now, its subagents too. It goes on with every message that waits. |
        | working | only a background subagent runs one | Send now          | Have it read every message that waits.                                                  |
        | working | no command runs                     | Send now          | Have it read every message that waits.                                                  |
        | waiting | the agent runs a command            | Stop and send now | Stop what it is doing now, its subagents too. It goes on with every message that waits. |
        | waiting | only a background subagent runs one | Send now          | Have it read every message that waits.                                                  |
        | waiting | no command runs                     | Send now          | Have it read every message that waits.                                                  |

    Scenario: While the app has lost T-Flow, the button is there and cannot be pressed
      Given work that is working, where the agent runs a command
      And the app shows a queued message of that work
      When that app loses its link to T-Flow
      Then the button "Stop and send now" beside the message cannot be pressed

  Rule: Where no agent is at work, the message can only be taken back

    What sets the agent going is elsewhere on the page: Resume, Start now or Retry. It reads the message then.

    Scenario Outline: Work that is <state>
      Given work that is <state>, where no command runs
      When the app shows a queued message of that work
      Then the only button beside the message is "Take this message back"

      Examples:
        | state       |
        | paused      |
        | queued      |
        | interrupted |
        | failed      |

  Rule: The agent may read the message a moment before the human sends it

    Scenario: Nothing comes of the button then, and the message waits no more
      Given a session in which the tool call "Bash pnpm vitest run" runs
      And the human's message "Also update the OpenAPI spec." is queued in that session
      And the app has that session open
      And the agent has read that message, which the app does not know yet
      When the human sends that message now
      Then T-Flow has refused that once
      And no message is queued in that session once the app knows
