Feature: Dragging the edge of the window leaves the human where they are in the session

  A window that is dragged takes on many sizes one after the other, and the text of the session is broken into
  other lines at each.

  Background:
    Given a window that is 1440 wide and 900 high
    And work whose agent is on the step "Implement"
    And its agent said 40 long paragraphs, from "Paragraph 1 of 40." to "Paragraph 40 of 40."
    And the human is on the page of the work

  Scenario: Reading further up
    Given the human scrolls up until "Paragraph 12 of 40." is at the top of the session
    When the human drags the window from 1440 wide to 390 in 40 steps
    Then "Paragraph 12 of 40." is at the top of the session
    When the human drags the window from 390 wide to 1440 in 40 steps
    Then "Paragraph 12 of 40." is at the top of the session

  Scenario: At the newest line
    When the human drags the window from 1440 wide to 390 in 40 steps
    And its agent says "And one more line."
    Then "And one more line." is in view at the end of the session

  Scenario: The agent goes on while the human reads further up
    Given the human scrolls up until "Paragraph 12 of 40." is at the top of the session
    And its agent said "And one more line."
    When the human makes the window 390 wide
    Then "Paragraph 12 of 40." is at the top of the session
