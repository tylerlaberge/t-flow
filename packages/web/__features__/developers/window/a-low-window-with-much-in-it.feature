Feature: In a window that is low, what is long gives way before anything is out of reach

  Rule: Under the session a long message scrolls in its box, and the buttons under it stay

    Background:
      Given a window of each of these widths, both 600 and 480 high:
        | 390 | 600 | 720 | 800 | 960 | 1280 |
      And work whose agent is on the step "Implement"
      And its agent wrote this todo list:
        | item                           | state   |
        | Add the replay_of column       | done    |
        | Cap a replay at 500 deliveries | current |
        | Update the OpenAPI spec        | pending |
      And that agent is running the command "pnpm vitest run src/dlq"
      And the human wrote "Run only the replay tests." to the agent, which cannot read it yet
      And the human is on the page of the work
      And the human opens the todo list

    Scenario: A message of nine lines
      When the human types a message of 9 lines in the box
      Then at each size every control of the page can be reached
      And at each size these buttons under that box are wholly in view: "Attach a file", "Interrupt", "Pause", "Queue"
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words

    Scenario: A message with three files
      Given the human picks the file "degraded-badge-sketch.png" to send
      And the human picks the file "vitest-dlq.log" to send
      And the human picks the file "failure-streak-query.sql" to send
      When the human types a message of 9 lines in the box
      Then at each size every control of the page can be reached
      And at each size these buttons under that box are wholly in view: "Attach a file", "Interrupt", "Pause", "Queue"
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words

  Rule: At a gate the summary has room to be read, however much stands over it

    Background:
      Given work whose agent is on the step "Write the plan"
      And its agent handed over a long title, the pull requests 441 to 446 of quietloop/switchyard, each under a name of 55 characters, and a summary of 60 paragraphs, the last of them "The last line of the plan."

    Scenario Outline: Under a long title and six links with long names, in windows <one> and <other> high
      Given a window of each of these widths, both <one> and <other> high:
        | 390 | 600 | 719 | 720 | 800 | 959 |
      When the human opens the page of the work
      Then at each size the mouse wheel brings "The last line of the plan." into view, the last line of the summary, with 5 lines or more to read at once
      And at each size the buttons "Request changes" and "Approve" under the handoff are wholly in view
      And at each size every control of the page can be reached

      Examples:
        | one | other |
        | 800 | 760   |
        | 720 | 680   |
        | 640 | 600   |

    Scenario Outline: The same while the human asks for changes, in windows <one> and <other> high
      Given a window of each of these widths, both <one> and <other> high:
        | 390 | 600 | 719 | 720 | 800 | 959 |
      And the human is on the page of the work
      When the human presses "Request changes" under the handoff
      Then at each size the mouse wheel brings "The last line of the plan." into view, the last line of the summary, with 3 lines or more to read at once
      And at each size every control of the page can be reached

      Examples:
        | one | other |
        | 830 | 800   |
        | 780 | 760   |
        | 720 | 680   |
        | 640 | 600   |
