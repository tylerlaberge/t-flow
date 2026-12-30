Feature: What a Claude agent spends is added up over every process that ran it

  Claude Code tells the tokens of each request to the model as it makes it. At the end of a turn it tells what
  it has counted in all: the tokens that the model read, those that it wrote, and the dollars.

  Rule: The tokens count at once, and the dollars when the turn ends

    Background:
      Given a Claude agent at work, under the setting "permissions: auto"

    Scenario: While the turn runs
      When a request reads 30000 tokens and writes 20
      Then the work has cost 30000 tokens read, 20 written, and 0 dollars

    Scenario: Once it has ended
      Given a request read 30000 tokens and wrote 20
      When its turn ends, and Claude Code has counted 91000 tokens read, 370 written, and 0.0071 dollars
      Then the work has cost 91000 tokens read, 370 written, and 0.0071 dollars

    Scenario: A request that Claude Code tells of again counts once, as it was told last
      Given a request read 30000 tokens and wrote 4
      When Claude Code tells of that request again, which by now wrote 21
      Then the work has cost 30000 tokens read, 21 written, and 0 dollars

    Scenario: Claude Code counts on from turn to turn, so its count is not added to the one before
      Given its turn ended, and Claude Code had counted 91000 tokens read, 370 written, and 0.0071 dollars
      When its turn ends, and Claude Code has counted 153000 tokens read, 480 written, and 0.0078 dollars
      Then the work has cost 153000 tokens read, 480 written, and 0.0078 dollars

  Rule: After T-Flow picked the agent up, only what is new is added

    A new process of Claude Code goes on from a count that an earlier one kept. A process that ended by itself has
    kept its last count. One that was killed has not, so the count before it stands. Claude Code does not say which it
    was: T-Flow tells it from the first count that the new process comes to.

    Background:
      Given a Claude agent that T-Flow picks up, whose work has cost 153000 tokens read, 480 written, and 0.0078 dollars
      And Claude Code has kept one of these counts of it:
        | read   | written | dollars |
        | 91000  | 370     | 0.0071  |
        | 153000 | 480     | 0.0078  |

    Scenario Outline: The new process goes on from <count>
      Given a request read 32000 tokens and wrote 4
      When its turn ends, and Claude Code has counted <read> tokens read, <written> written, and <dollars> dollars
      Then the work has cost 185000 tokens read, 484 written, and 0.0083 dollars

      Examples:
        | count                                       | read   | written | dollars |
        | the last one: the process before ended well | 185000 | 484     | 0.0083  |
        | the one before it: that process was killed  | 123000 | 374     | 0.0076  |
        | nothing: Claude Code kept none of them      | 32000  | 4       | 0.0005  |

    Scenario: A long first turn on the older count is not taken for a short one on the last
      Given a request read 70000 tokens and wrote 4
      When its turn ends, and Claude Code has counted 161000 tokens read, 374 written, and 0.0082 dollars
      Then the work has cost 223000 tokens read, 484 written, and 0.0089 dollars

  Rule: A turn that was cut off is counted once

    Scenario: Its tokens count while it runs, and its dollars with the first turn after it
      Given a Claude agent at work, under the setting "permissions: auto"
      And a request read 91000 tokens and wrote 4
      And its turn ended, and Claude Code had counted 91000 tokens read, 370 written, and 0.0071 dollars
      And a request read 30000 tokens and wrote 10
      And T-Flow was stopped in the middle of that turn, and has picked the agent up again
      And a request read 32000 tokens and wrote 4
      When its turn ends, and Claude Code has counted 153000 tokens read, 384 written, and 0.0079 dollars
      Then the work has cost 153000 tokens read, 384 written, and 0.0079 dollars
