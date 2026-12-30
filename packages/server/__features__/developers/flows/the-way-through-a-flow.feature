Feature: Work takes the steps of its flow one after the other

  Whatever its shape, a flow says which step comes next, and which one a request for changes leads to.

  Background:
    Given a flow with these steps:
      | stage | step     | by    | changes return to |
      | Build | Write it | agent |                   |
      | Build | Check it | agent |                   |
      | Build | Judge it | human | build             |
      | Ship  | Ship it  | human | none              |

  Scenario: The steps are taken stage by stage, in the order of each
    Then work on that flow takes these steps, in this order:
      | stage | step     |
      | Build | Write it |
      | Build | Check it |
      | Build | Judge it |
      | Ship  | Ship it  |

  Scenario Outline: After "<step>" comes "<next>": <why>
    Then after the step "<step>" comes the step "<next>"

    Examples:
      | step     | next     | why                         |
      | Write it | Check it | the next of its stage       |
      | Judge it | Ship it  | the first of the next stage |

  Scenario: Nothing comes after the last step
    Then nothing comes after the step "Ship it"

  Scenario: A request for changes leads to the first step of the stage that the gate names
    Then a request for changes at the step "Judge it" leads to the step "Write it"

  Scenario Outline: No request for changes leads anywhere from <where>
    Then a request for changes at the step "<step>" leads nowhere

    Examples:
      | where                   | step     |
      | a gate that says "none" | Ship it  |
      | a step of the agent's   | Write it |
