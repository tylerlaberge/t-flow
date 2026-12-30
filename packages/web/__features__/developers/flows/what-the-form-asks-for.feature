Feature: The Add work form asks for what the flow takes, and nothing else

  A flow takes a link, or a description. The form has a box for the one that the picked flow takes, and
  no other choice to make between the two. "Chore" does not say what it takes: that is a description.

  Background:
    Given these flows, each with a step of the agent's and then a gate:
      | flow          | input       | default |
      | From an issue | link        | yes     |
      | One-off task  | description |         |
      | Chore         |             |         |

  Rule: The picked flow says which box there is

    Scenario: A flow that takes a link asks for the link, ready to be typed in
      Given the human is on the board
      And the board draws the default flow "From an issue", of "1 stage · 1 gate"
      When the human presses "Add work"
      Then the flow "From an issue" is picked in the form
      And the form has the box "Link", and none to describe the work in
      And the cursor is in its box "Link"

    Scenario Outline: "<flow>" takes a description, and asks for that
      Given the human is in the Add work form
      When the human picks the flow "<flow>"
      Then the form has the box "Describe the work", and none for a link

      Examples:
        | flow         |
        | One-off task |
        | Chore        |

    Scenario: Each flow says what it takes, where it is picked
      When the human is in the Add work form
      Then the form says of the flow "From an issue" that it "takes a link"
      And the form says of the flow "One-off task" that it "takes a description"
      And the form says of the flow "Chore" that it "takes a description"

    Scenario: There is no button to pick between a link and a description
      When the human is in the Add work form
      Then the form has none of these buttons:
        | Describe it  |
        | GitHub issue |

  Rule: Work starts from what its flow takes

    Scenario: From a link
      Given the human is in the Add work form
      And the human gave the link "https://github.com/quietloop/switchyard/issues/412"
      When the human starts the work
      Then the board has the row "#412", of work from the link "https://github.com/quietloop/switchyard/issues/412"

    Scenario: As it was described, on the flow that was picked
      Given the human is in the Add work form
      And the human picked the flow "One-off task"
      And the human described the work as "Bump Node to 22"
      When the human starts the work
      Then the board has the row "Bump Node to 22", of work that was described
      And the row "Bump Node to 22" contains the words "One-off task"

  Rule: What was typed for one flow is not lost, and does not count for another

    Scenario: It is there again when its flow is picked again
      Given the human is in the Add work form
      And the human picked the flow "One-off task"
      And the human described the work as "Bump Node to 22"
      And the human picked the flow "From an issue"
      When the human picks the flow "One-off task"
      Then the box "Describe the work" of the form says "Bump Node to 22"

    Scenario: Work cannot start while the box in view is empty
      Given the human is in the Add work form
      And the human picked the flow "One-off task"
      And the human described the work as "Bump Node to 22"
      And "Start work" is on
      When the human picks the flow "From an issue"
      Then "Start work" is off
