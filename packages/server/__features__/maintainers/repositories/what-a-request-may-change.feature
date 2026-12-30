Feature: Whether a request may change something is a matter of the repository that it is about

  Of the repositories on the board one may be trusted and there, while another is not trusted yet, and a third is
  gone. Each request is asked of the one that it is about, and of no other.

  Here the board is by itself, with no server around it. It has the repository "ready", which is trusted and there,
  "fresh", which was never trusted, and "gone", which was trusted, and whose folder was deleted. Each has a piece of
  work.

  Background:
    Given the repositories "ready", "fresh" and "gone", each with a piece of work

  Scenario Outline: One that changes <what>
    Then a request that changes "<what>" is "<ready>" in "ready"
    And a request that changes "<what>" is "<fresh>" in "fresh"
    And a request that changes "<what>" is "<gone>" in "gone"

    Examples:
      | what                                      | ready   | fresh                | gone                          |
      | a piece of work                           | allowed | refused: not_trusted | refused: repository_not_there |
      | something in the repository               | allowed | refused: not_trusted | refused: repository_not_there |
      | the board, to take a piece of work off it | allowed | refused: not_trusted | allowed                       |
      | nothing in any repository                 | allowed | allowed              | allowed                       |

  Scenario: One that names what is not on the board is refused
    Then a request that changes "a piece of work" is "refused: not_found" in "nowhere"
    And a request that changes "something in the repository" is "refused: unknown_repository" in "nowhere"
