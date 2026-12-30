Feature: Work does not fail since its disk was unplugged

  T-Flow sees a few seconds late that the disk of a repository is gone. An agent that works on it may come to that
  before, and stop with an error of the disk. So T-Flow looks whether the repository is there before it says that
  the work has failed.

  Here a piece of work is by itself, with no server around it.

  Background:
    Given work by itself, whose agent is on the step "Write it"
    And its agent has begun on it

  Scenario: Where the repository is there, the work has failed
    When its agent stops with the error "EIO: i/o error", and its repository is there
    Then it says that it failed with "EIO: i/o error"

  Scenario: Where the disk was unplugged, it has not
    When its agent stops with the error "EIO: i/o error", and its disk turns out to be unplugged
    Then its state is "working", and it says of no failure
    And T-Flow looked once whether the repository is there

  Scenario: The agent goes on once the disk is back
    Given its agent stopped with the error "EIO: i/o error", and its disk turned out to be unplugged
    When T-Flow takes it up again
    Then its state is "working", and it says of no failure
    And what its agent is told contains each of these:
      | The T-Flow server restarted while you were working. Nothing you did was lost: carry on from where you were. |

  Scenario: What the agent could not be told, since its disk was unplugged, it is told once that is back
    Given its agent was to be told "Mind the changelog."
    And its agent stopped with the error "EIO: i/o error", and its disk turned out to be unplugged
    And its state is "working", and it says of no failure
    When T-Flow takes it up again
    Then its agent is told, word for word:
      """
      The T-Flow server restarted while you were working. Nothing you did was lost: carry on from where you were.

      Mind the changelog.
      """
