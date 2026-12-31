Feature: The app can be used from the keyboard

  Scenario: The question mark lists the keys
    Given the human is on the board
    When the human presses the key "?"
    Then a sheet lists these keys:
      | keys    | what they do                                                    |
      | N       | Next thing waiting                                              |
      | A       | Add work                                                        |
      | G B     | Go to the board                                                 |
      | G F     | Go to Flows                                                     |
      | J K     | Move along the rows of the board                                |
      | ↵       | Open the row in focus                                           |
      | 1 2 3 4 | Pick a tab of a piece of work, or an answer when the agent asks |
      | ⌘↵      | Approve at a gate, or send the form that is open                |
      | esc     | Interrupt the agent, or shut what is open                       |
      | ?       | This sheet                                                      |

  Scenario: Escape shuts that sheet
    Given the human is on the board
    And the human opened the sheet of keys
    When the human presses the key "Escape"
    Then the sheet of keys is shut

  Rule: G and a letter lead to a view

    Scenario: G and F lead to the Flows view
      Given the human is on the board
      When the human presses the keys "g f", one after the other
      Then the page has the address "/flows", the title "Flows — T-Flow" and the heading "Flows"

    Scenario: G and B lead to the board
      Given the human is on the Flows view
      When the human presses the keys "g b", one after the other
      Then the board is open, and says "The line is clear."

    Scenario: The key after the two is one of its own again
      Given work "Rate-limit the events API" that waits at the gate "Approve the plan"
      And the human is on the board
      When the human presses the keys "g f n", one after the other
      Then the heading of the page is "Rate-limit the events API"

  Rule: J and K move along the rows of the board, down and up

    Background:
      Given an agent at work on "CSV export for the delivery log"
      And an agent at work on "Bump Node to 22"
      And work "Rate-limit the events API" that waits at the gate "Approve the plan"
      And the human is on the board
      And the board has these sections, from the top:
        | Needs you | 01 |
        | In flight | 02 |

    Scenario Outline: "<keys>" leads to <where>
      When the human presses the keys "<keys>", one after the other
      Then the row "<row>" is in focus

      Examples:
        | keys    | where                                         | row                             |
        | j       | the first row                                 | Rate-limit the events API       |
        | j j     | the next one, though it is in another section | CSV export for the delivery log |
        | j j k   | the first again                               | Rate-limit the events API       |
        | j j j j | the last, where it stays                      | Bump Node to 22                 |

    Scenario: Enter opens the row in focus
      Given the human pressed the keys "j j", one after the other
      And the row "CSV export for the delivery log" is in focus
      When the human presses the key "Enter"
      Then the heading of the page is "CSV export for the delivery log"

  Rule: On the page of a piece of work, the numbers pick its tabs

    Scenario Outline: <key> opens "<tab>"
      Given work whose agent is on the step "Implement"
      And the human opened the tab "<from>" of the work
      When the human presses the key "<key>"
      Then the tab "<tab>" is open

      Examples:
        | key | tab         | from    |
        | 1   | Handoff     | History |
        | 2   | Attachments | History |
        | 3   | Details     | History |
        | 4   | History     | Details |

    Scenario: The arrows move from one tab to the next, and open it
      Given work whose agent is on the step "Implement"
      And the human opened the tab "Details" of the work
      When the human presses the arrow to the right on the tab "Details"
      Then the tab "History" is open
      And the tab "History" is in focus

  Rule: A key that is typed into a box is only a letter

    Scenario: What the keys would do does not happen
      Given work "Rate-limit the events API" that waits at the gate "Approve the plan"
      And an agent at work on "CSV export for the delivery log"
      And the human is on the page of the work
      When the human types "a note with g, f, n and 2 in it" in the box
      Then the box to write to the agent has "a note with g, f, n and 2 in it" in it
      And the human is still on the page of the work
      And the tab "Details" is open
      And the Add work form is shut

  Rule: What has the focus shows it

    Scenario: What is reached with the Tab key has a ring around it
      Given the human is on the board
      When the human presses the key "Tab"
      Then the first link of the page is in focus, with a ring around it
