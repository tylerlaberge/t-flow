Feature: The human sees which work T-Flow took up again after a restart

  Rule: An agent that was at work goes on by itself

    Scenario: Its row says that it was resumed, and follows what it does
      Given an agent at work on "Rate-limit the events API"
      And the human is on the board
      When T-Flow is killed, and starts again
      And its agent says "Carrying on with the replay service."
      Then "In flight" has the row "Rate-limit the events API", which says "Resumed"
      And the row "Rate-limit the events API" contains the words "Carrying on with the replay service."

    Scenario: Its session is whole, though the page was open all the time
      Given work whose agent is on the step "Implement"
      And its agent said "Implementing against the approved tests."
      And the human is on the page of the work
      And the session shows that the agent said "Implementing against the approved tests."
      When T-Flow is killed, and starts again
      And its agent says "Carrying on with the replay service."
      Then the session shows that the agent said "Implementing against the approved tests."
      And the session says that the server stopped
      And the session shows that the agent said "Carrying on with the replay service."

  Rule: An agent that was in the middle of a command waits for the human

    Background:
      Given an agent at work on "Bump Node to 22"
      And the work came to the step "Implement"
      And that agent is running the command "docker build -t switchyard:dev ."

    Scenario: Its row is under "Needs you", and asks whether to run the command again
      Given the human is on the board
      When T-Flow is killed, and starts again
      Then "Needs you" has these rows, from the top:
        | title           | mark                                | whose turn | step                    | clock          |
        | Bump Node to 22 | Interrupted when the server stopped | You        | Interrupted · Implement | {time} waiting |
      And the row "Bump Node to 22" contains the words "Was running Bash docker build -t switchyard:dev . when the server stopped. Run it again?"
      And the pill in the top bar says "1 needs you"

    Scenario: "Resume" on that row sets it going
      Given T-Flow was killed, and started again
      And the human is on the board
      When the human presses "Resume" on the row "Bump Node to 22"
      Then "In flight" has the row "Bump Node to 22", which says "Agent"

    Scenario: Its session has a mark where the server stopped, and shows the command as cut off
      Given T-Flow was killed, and started again
      When the human opens the page of the work
      Then the session says that the server stopped
      And the line of the tool call "Bash docker build -t switchyard:dev ." ends with "interrupted"
