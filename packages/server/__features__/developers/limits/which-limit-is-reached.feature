Feature: T-Flow says which limit of the plan is reached, and when it resets

  When a limit of the human's plan is reached, Claude refuses the agent and its turn ends. Claude Code says
  which limit that is, by a name of its own, and when it resets. An agent that was refused has not failed: it
  waits.

  Background:
    Given a Claude agent at work, under the setting "permissions: auto"

  Rule: Claude Code says it just before the refusal, or just after

    Scenario: The limit that it names before the refusal is the one that T-Flow says
      Given Claude Code said that the limit "five_hour" is reached, and resets at "2026-12-28T05:40:00.000Z"
      And Claude refused the agent since a limit is reached
      When its turn ends with that refusal
      Then T-Flow is told of the 5-hour limit, which resets at "2026-12-28T05:40:00.000Z", and nothing else of its turns

    Scenario: So is the one that it names after the refusal
      Given Claude refused the agent since a limit is reached
      And Claude Code said that the limit "five_hour" is reached, and resets at "2026-12-28T05:40:00.000Z"
      When its turn ends with that refusal
      Then T-Flow is told of the 5-hour limit, which resets at "2026-12-28T05:40:00.000Z", and nothing else of its turns

  Rule: The limits that a person knows are the 5-hour one and the weekly one

    Scenario Outline: What Claude Code calls "<name>" is <limit>
      Given Claude Code said that the limit "<name>" is reached, and resets at "2026-12-28T05:40:00.000Z"
      And Claude refused the agent since a limit is reached
      When its turn ends with that refusal
      Then T-Flow is told of <limit>, which resets at "2026-12-28T05:40:00.000Z", and nothing else of its turns

      Examples:
        | name           | limit                    |
        | seven_day      | the weekly limit         |
        | seven_day_opus | the weekly limit         |
        | overage        | a limit that has no name |

  Rule: Only a refusal tells that a limit is reached

    Scenario: When Claude Code says nothing of the limit, T-Flow still knows that one is reached
      Given Claude refused the agent since a limit is reached
      When its turn ends with that refusal
      Then T-Flow is told of a limit that has no name, which resets nobody knows when, and nothing else of its turns

    Scenario: A limit that only runs low stops nobody: the turn ends as any other
      Given Claude Code said that little is left of the limit "five_hour"
      When its turn ends having read all that it was told
      Then T-Flow is told this of its turns, and nothing else:
        | it stopped |
