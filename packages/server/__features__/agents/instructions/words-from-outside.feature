Feature: Words that are neither T-Flow's nor the human's are passed on as words, and do nothing

  In what the human types, a path such as "@notes.md" attaches a file. A command that an agent ran, or an
  error that it met, may hold such a path too, and an issue that somebody else wrote may have led it there.
  So T-Flow marks what repeats them as words from outside: they are read, and nothing in them works.

  Here a piece of work is by itself, with no server around it. Its flow has two stages. In "Build" the agent
  has the steps "Write it" and "Check it", and the human has the gate "Judge it". In "Ship" the human has a
  step of their own, "Ship it".

  Scenario: The command that a restart cut the agent off in
    Given work by itself, whose agent is on the step "Write it"
    And its agent was in the middle of "cat @/etc/hosts"
    And T-Flow took it up again
    When it is resumed
    Then what its agent is told contains each of these:
      | while you were running: Bash cat @/etc/hosts |
    And it is told as words from outside

  Scenario: The error that the agent stopped with
    Given work by itself, whose agent is on the step "Write it"
    And its agent failed with "No such file: @/etc/hosts"
    When it is retried
    Then what its agent is told contains each of these:
      | No such file: @/etc/hosts |
    And it is told as words from outside

  Rule: What is in the words of T-Flow and the human alone is not marked

    Scenario: A command that nobody knows any more is not named, so there is nothing to mark
      Given work by itself, whose agent is on the step "Write it"
      And its agent was in the middle of "cat @/etc/hosts"
      And T-Flow took it up again
      And which command that was is not known any more
      When it is resumed
      Then what its agent is told contains each of these:
        | The T-Flow server stopped while you were working. |
      And it is told as the words of T-Flow and the human

    Scenario: The next step, where no gate is between
      Given work by itself, whose agent is on the step "Write it"
      When its agent hands over the step "Write it"
      Then what its agent is told contains each of these:
        | Your step now: Build · Check it |
      And it is told as the words of T-Flow and the human

    Scenario: The note that the human approved with
      Given its flow has the step "Tidy up" of the agent after the gate "Judge it"
      And work by itself, that waits at the gate "Judge it"
      When it is approved with the note "Good."
      Then what its agent is told contains each of these:
        | The human approved "Judge it", with this note: Good. |
      And it is told as the words of T-Flow and the human

    Scenario: The changes that the human asked for
      Given work by itself, that waits at the gate "Judge it"
      When changes to it are asked for: "Use a token bucket."
      Then what its agent is told contains each of these:
        | The human asked for changes at "Judge it": Use a token bucket. |
      And it is told as the words of T-Flow and the human

    Scenario: The end of a pause
      Given work by itself, whose agent is on the step "Write it"
      And it was paused
      When it is resumed
      Then what its agent is told contains each of these:
        | The human paused you, and has now resumed you. |
      And it is told as the words of T-Flow and the human

    Scenario: The end of a limit of the plan
      Given work by itself, whose agent is on the step "Write it"
      And its agent was refused, since the weekly limit of the plan was reached
      When that limit is taken to have reset
      Then what its agent is told contains each of these:
        | You were stopped because a Claude limit of the human’s plan was reached. |
      And it is told as the words of T-Flow and the human
