Feature: A message or an answer that comes late is told with what belongs to it

  What the human wrote or answered may not reach the agent when they send it. The agent is told it when its
  work is taken up again.

  Here a piece of work is by itself, with no server around it. Its flow has two stages. In "Build" the agent
  has the steps "Write it" and "Check it", and the human has the gate "Judge it". In "Ship" the human has a
  step of their own, "Ship it".

  Background:
    Given work by itself, whose agent is on the step "Write it"

  Scenario: A message is told as the human wrote it, with where its files are
    Given the message "Read @a.md" could not reach its agent, with a file "log.txt" that is at "/files/log.txt"
    When T-Flow takes it up again
    Then what its agent is told contains each of these:
      | The human wrote this to you while you could not be reached: Read @a.md |
      | Files attached to that message:                                        |
      | - log.txt: /files/log.txt                                              |
    And it is told as the words of T-Flow and the human

  Scenario: An answer in the human's own words is told with the question that it answers
    Given the answer "Per key." to its question "Per key, or per project?" could not reach its agent
    When T-Flow takes it up again
    Then what its agent is told contains each of these:
      | You asked the human: "Per key, or per project?"               |
      | The answer could not reach you when it came. It was: Per key. |
      | Go on with your step.                                         |
    And it is told as words from outside

  Scenario: So is an option that the human picked
    Given the option "Per project", picked for its question "Per key, or per project?", could not reach its agent
    When T-Flow takes it up again
    Then what its agent is told contains each of these:
      | You asked the human: "Per key, or per project?"                  |
      | The answer could not reach you when it came. It was: Per project |
    And it is told as words from outside

  Scenario: A permission that comes late allows nothing: the agent has to ask once more
    Given the answer "Allow once" could not reach its agent, which had asked to be allowed "Bash cat @/etc/hosts"
    When T-Flow takes it up again
    Then what its agent is told contains each of these:
      | You asked to be allowed this:\nBash cat @/etc/hosts                       |
      | The answer could not reach you when it came. It was: Allow once           |
      | If you still need that call, make it again: the human is asked once more. |
    And it is told as words from outside
