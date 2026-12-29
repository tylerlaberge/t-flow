Feature: A session can be read from any of its lines on

  Whoever has read a part of it asks for what came after that, by the number of the last line that they have.

  Scenario: What was written after that line is given, and nothing before it
    Given work whose agent is on the step "Write the plan"
    And its agent said "First."
    And its agent said "Second."
    And its agent said "Third."
    When the session is read from after the line "First."
    Then the reader gets these lines, and no other:
      | what           | words   |
      | the agent said | Second. |
      | the agent said | Third.  |

  Scenario: After its last line there is nothing
    Given work whose agent is on the step "Write the plan"
    When the session is read from after its last line
    Then the reader gets no lines

  Scenario: Work that does not exist has no session
    When the session of work that does not exist is read
    Then the request is refused with status 404 and the code "not_found"
