Feature: The head of the page says which flow the work follows

  The Details say it too, but the human has to open those. The head is there whichever tab is open.

  Rule: The flow is in the head from the start of the work, and stays when it is done

    Scenario: While the work waits at a gate, with the handoff open and not the details
      Given the work "Bump Node to 22" on the flow "Quick fix"
      And the work came to the gate "Look it over"
      When the human opens the page of the work
      Then the tab "Handoff" is open
      And the head of the page has the name of the flow, "Quick fix"
      And the flow in the head of the page, when pointed at, says "Follows the flow Quick fix"

    Scenario: After the work was finished
      Given the work "Fix timezone drift" on the flow "Hardened change"
      And the work was finished
      When the human opens the page of the work
      Then the head of the page says "Done"
      And the head of the page has the name of the flow, "Hardened change"
      And the flow in the head of the page, when pointed at, says "Followed the flow Hardened change"

    Scenario: It changes from "Follows" to "Followed" at the last gate, with the page open
      Given the work "Bump Node to 22" on the flow "Quick fix"
      And the work came to the gate "Merge"
      And the human is on the page of the work
      And the flow in the head of the page, when pointed at, says "Follows the flow Quick fix"
      When the work is approved
      Then the flow in the head of the page, when pointed at, says "Followed the flow Quick fix"

    Scenario: A screen reader says that it is the flow, and then its name
      Given the work "Bump Node to 22" on the flow "Quick fix"
      When the human opens the page of the work
      Then a screen reader reads the flow in the head of the page as "Flow" and then "Quick fix"

  Rule: It is in view at every size of the window

    Background:
      Given a window of each of these widths, both 800 and 480 high:
        | 390 | 600 | 800 | 960 | 1280 | 1440 | 1920 |

    Scenario: While the agent works
      Given the work "Bump Node to 22" on the flow "Hardened change"
      When the human opens the page of the work
      Then at each size the flow "Hardened change" in the head of the page is wholly in view
      And at each size no words lie over other words

    Scenario: At a gate
      Given the work "Bump Node to 22" on the flow "Hardened change"
      And the work came to the gate "Approve the threat model"
      When the human opens the page of the work
      Then at each size the flow "Hardened change" in the head of the page is wholly in view
      And at each size the buttons "Request changes" and "Approve" under the handoff are wholly in view
      And at each size no words lie over other words

    Scenario: After the work was finished
      Given the work "Bump Node to 22" on the flow "Hardened change"
      And the work was finished
      When the human opens the page of the work
      Then at each size the flow "Hardened change" in the head of the page is wholly in view
      And at each size no words lie over other words

  Rule: It takes no room from the step in hand where there is some left

    Scenario Outline: In a window <width> wide and only 480 high
      Given a window that is <width> wide and 480 high
      And the work "Bump Node to 22" on the flow "Hardened change"
      And the work came to the step "Run the security-review agent"
      When the human opens the page of the work
      Then the head of the page names the step "Security review · Run the security-review agent", with none of it cut off

      Examples:
        | width |
        | 1280  |
        | 1440  |
        | 1920  |

  Rule: A name that is too long for its place can still be read in full

    Background:
      Given these flows, each with a step of the agent's and then a gate:
        | flow                                                                     |
        | Hardened change with a threat model and a load profile before it is live |
      And the work "Bump Node to 22" on the flow "Hardened change with a threat model and a load profile before it is live"

    Scenario Outline: All of it is there in a window <width> wide and 800 high
      Given a window that is <width> wide and 800 high
      When the human opens the page of the work
      Then no part of the flow's name is cut off in the head of the page

      Examples:
        | width |
        | 1440  |
        | 390   |

    Scenario Outline: In a window <width> wide and only 480 high it is there when pointed at
      Given a window that is <width> wide and 480 high
      When the human opens the page of the work
      Then the flow in the head of the page, when pointed at, says "Follows the flow Hardened change with a threat model and a load profile before it is live"

      Examples:
        | width |
        | 1440  |
        | 390   |

  Rule: It is the flow that the work was started with, whatever becomes of that in the flows file

    Background:
      Given these flows, each with a step of the agent's and then a gate:
        | flow          |
        | Quick fix     |
        | Planned first |
      And the work "Fix timezone drift" on the flow "Quick fix"
      And the work was finished
      And the work "Bump Node to 22" on the flow "Quick fix"

    Scenario Outline: The flow was given another name: <work>
      Given the human gave the flow "Quick fix" the name "Small change" in the flows file
      When the human opens the page of "<title>"
      Then the head of the page has the name of the flow, "Quick fix"

      Examples:
        | work            | title              |
        | unfinished work | Bump Node to 22    |
        | finished work   | Fix timezone drift |

    Scenario Outline: The flow is gone, with the whole flows file: <work>
      Given the human deleted the flows file, and T-Flow has no flows any more
      When the human opens the page of "<title>"
      Then the head of the page has the name of the flow, "Quick fix"

      Examples:
        | work            | title              |
        | unfinished work | Bump Node to 22    |
        | finished work   | Fix timezone drift |
