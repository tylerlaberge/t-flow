Feature: The browser notifies the human of what begins to wait while they are in another window

  The human has allowed T-Flow to notify them. A notification has a title, and a line of text under it.

  Rule: It says what to do, and of which work

    Scenario: At a gate it is titled with the step to do, and says the work, its issue, and where it stands
      Given the default flow takes a link
      And work from the link "https://github.com/quietloop/switchyard/issues/412"
      And its agent gave the work the title "Rate-limit the events API"
      And the human has the board open, and is in another window
      When its agent hands over "Plan written"
      Then the browser notifies the human of this, and of nothing else:
        | title            | text                                             |
        | Approve the plan | Rate-limit the events API · #412 · Plan, cycle 1 |

    Scenario: For a question it is titled with the question
      Given an agent at work on "Rate-limit the events API"
      And the work came to the step "Implement"
      And the human has the board open, and is in another window
      When that agent asks "Fix it here, or as a follow-up?", to be answered with "Fix it here" or "Follow-up"
      Then the browser notifies the human of this, and of nothing else:
        | title                           | text                                         |
        | Fix it here, or as a follow-up? | Rate-limit the events API · Develop, cycle 1 |

    Scenario: For a failure it says the error
      Given an agent at work on "Rate-limit the events API"
      And the human has the board open, and is in another window
      When that agent fails with "API error 529: overloaded."
      Then the browser notifies the human of this, and of nothing else:
        | title                             | text                       |
        | Failed: Rate-limit the events API | API error 529: overloaded. |

  Rule: The human is not disturbed for anything else

    Scenario: Not for what an agent says, nor for a step that ends at no gate
      Given an agent at work on "Rate-limit the events API"
      And the work came to the step "Implement"
      And the human has the board open, and is in another window
      When its agent says "Implementing."
      And its agent hands over "Implemented"
      Then the row "Rate-limit the events API" contains the words "Run the code-review agent"
      And the browser has notified the human of nothing

    Scenario: Not for what waited already when the app was opened
      Given work "Rate-limit the events API" that waits at the gate "Approve the plan"
      When the human has the board open, and is in another window
      Then the pill in the top bar says "1 needs you"
      And the browser has notified the human of nothing

    Scenario: Not while the human looks at the app, which shows it anyway
      Given an agent at work on "Rate-limit the events API"
      And the human has the board open, and looks at it
      When its agent hands over "Plan written"
      Then the pill in the top bar says "1 needs you"
      And the browser has notified the human of nothing

    Scenario: Once they turn to another window, they are notified of what comes from then on
      Given an agent at work on "CSV export for the delivery log"
      And an agent at work on "Rate-limit the events API"
      And the human has the board open, and looks at it
      And its agent handed over "Plan written"
      And the pill in the top bar says "1 needs you"
      And the human turned to another window
      When the agent of "CSV export for the delivery log" hands over "Plan written"
      Then the browser notifies the human of this, and of nothing else:
        | title            | text                                            |
        | Approve the plan | CSV export for the delivery log · Plan, cycle 1 |
