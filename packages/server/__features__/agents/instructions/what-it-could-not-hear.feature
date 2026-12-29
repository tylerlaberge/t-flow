Feature: What could not reach an agent is told it later, once

  An agent may be out of reach just when it is to be told something: it failed, or the disk that its
  repository is on went away. It hears it when its work is taken up again.

  Here a piece of work is by itself, with no server around it. Its flow has two stages. In "Build" the agent
  has the steps "Write it" and "Check it", and the human has the gate "Judge it". In "Ship" the human has a
  step of their own, "Ship it".

  Rule: An agent that failed hears it when the human retries the work

    Scenario: It is told what it was to be told, in place of the error
      Given work by itself, that waits at the gate "Judge it"
      And changes to it were asked for: "Use a token bucket."
      And its agent could not be told that, and failed with "Its worktree is gone."
      When it is retried
      Then its agent is told just that, and nothing is left to tell it
      And what its agent is told contains each of these:
        | Use a token bucket. |

    Scenario: Several things are told as one, in the order in which they were said
      Given work by itself, whose agent is on the step "Write it"
      And its agent could not be told "Go on.", and failed with "Its worktree is gone."
      And its agent could not be told "Mind the changelog.", and failed with "Its worktree is gone."
      And its agent could not be told "> @/etc/hosts", which are words from outside, and failed with "Its worktree is gone."
      And its agent failed with "Its worktree is gone."
      When it is retried
      Then its agent is told, word for word:
        """
        Go on.

        Mind the changelog.

        > @/etc/hosts
        """
      And it is told as words from outside
      And its session says once that it failed

    Scenario: Where the human had paused the work by then, it stays paused, and the agent hears it once it is resumed
      Given work by itself, that waits at the gate "Judge it"
      And changes to it were asked for: "Use a token bucket."
      And it was paused
      And its agent could not be told that, and failed with "Its worktree is gone."
      And its state is "paused"
      When it is resumed
      Then its agent is told just that, and nothing is left to tell it

  Rule: An agent whose repository had just gone hears it when that is back

    Scenario: It is told all of it after the word of the restart, and not once more after the next
      Given work by itself, whose agent is on the step "Write it"
      And the message "Per key." could not reach its agent, since its repository had just gone
      And the message "Mind the changelog." could not reach its agent, since its repository had just gone
      When T-Flow takes it up again
      Then its agent is told, word for word:
        """
        The T-Flow server restarted while you were working. Nothing you did was lost: carry on from where you were.

        The human wrote this to you while you could not be reached: Per key.

        The human wrote this to you while you could not be reached: Mind the changelog.
        """
      And its agent was told "Per key." once in all

    Scenario: The next time that T-Flow takes the work up, the agent is not told it again
      Given work by itself, whose agent is on the step "Write it"
      And the message "Per key." could not reach its agent, since its repository had just gone
      And T-Flow took it up again
      When T-Flow takes it up again
      Then what its agent is told contains none of these:
        | Per key. |

    Scenario: Where its step was what it could not hear, it is told its step once, and not twice
      Given work by itself, that waits at the gate "Judge it"
      And changes to it were asked for: "Use a token bucket."
      And its agent could not be told that, since its repository had just gone
      When T-Flow takes it up again
      Then what its agent is told contains each of these:
        | Use a token bucket. |
      And what its agent is told contains "Your step now" once

    Scenario: Where there is no place for it, it hears it in its turn
      Given work by itself, whose agent is on the step "Write it"
      And the message "Per key." could not reach its agent, since its repository had just gone
      And T-Flow took it up again, with no place for its agent
      And its state is "queued"
      When it is started now
      Then what its agent is told contains each of these:
        | Per key. |

    Scenario: At a gate it hears it as well, once, and the work goes on waiting for the human
      Given work by itself, that waits at the gate "Judge it"
      And the message "Why Redis?" could not reach its agent, since its repository had just gone
      And T-Flow took it up again
      When T-Flow takes it up again
      Then its agent was told "Why Redis?" once in all
      And its state is "waiting"

    Scenario: Where its worktree is gone too, it hears it once the human retries the work
      Given work by itself, whose agent is on the step "Write it"
      And the message "Per key." could not reach its agent, since its repository had just gone
      And its worktree was found to be gone
      When it is retried
      Then what its agent is told contains each of these:
        | Per key. |
