Feature: An agent that goes on without its session is told the work once more

  Claude Code keeps no session for ever. An agent whose session is gone begins a new one, and is told the
  work first, before what it was to be told.

  Here a piece of work is by itself, with no server around it. Its flow has two stages. In "Build" the agent
  has the steps "Write it" and "Check it", and the human has the gate "Judge it". In "Ship" the human has a
  step of their own, "Ship it".

  Scenario: It is told all that the first one was told: the work, its files, and the step that it is on
    Given the file "log.txt" came with it, which its agent finds at "/files/log.txt"
    And work by itself, whose agent is on the step "Check it"
    When its agent has to go on without the session that it had
    Then what its agent is told contains each of these:
      | You take over work that was begun in another session |
      | You are working on: Rate-limit the events API        |
      | Hold each key to 600 requests a minute.              |
      | - log.txt: /files/log.txt                            |
      | Your step now: Build · Check it                      |
      | Run the checks.                                      |

  Scenario: Of work from a link it is told to read the link again, and to give the work a title
    Given work by itself, from the link "https://acme.atlassian.net/browse/PAY-123"
    And the human added to it: "Only the card payments."
    When its agent has to go on without the session that it had
    Then what its agent is told contains each of these:
      | You are working on this Jira ticket: https://acme.atlassian.net/browse/PAY-123 |
      | Read it before you do anything else                                            |
      | Then give the work a title                                                     |
      | The human added: Only the card payments.                                       |
    And it is told as the words of T-Flow and the human

  Scenario: Work that has its title by then is not to be given another
    Given work by itself, from the link "https://acme.atlassian.net/browse/PAY-123"
    And its agent gave it the title "Refund a payment twice"
    When its agent has to go on without the session that it had
    Then what its agent is told contains each of these:
      | Read it before you do anything else |
    And what its agent is told contains none of these:
      | give the work a title |

  Scenario: At a gate it is told that the work waits for the human, and nothing of what they do there
    Given its flow says of the step "Judge it": "You merge the pull request and mark it done."
    And work by itself, that waits at the gate "Judge it"
    When its agent has to go on without the session that it had
    Then what its agent is told contains each of these:
      | Hold each key to 600 requests a minute.                 |
      | The work waits for the human now, at "Build · Judge it" |
      | answer what they write to you                           |
    And what its agent is told contains none of these:
      | Your step now              |
      | You merge the pull request |
      | hand it over               |

  Scenario: Of work that is finished it is told no step, and not that the work waits
    Given work by itself, that waits at the gate "Judge it"
    And it was approved
    And it was approved
    When its agent has to go on without the session that it had
    Then what its agent is told contains each of these:
      | Hold each key to 600 requests a minute. |
    And what its agent is told contains none of these:
      | Your step now       |
      | waits for the human |
