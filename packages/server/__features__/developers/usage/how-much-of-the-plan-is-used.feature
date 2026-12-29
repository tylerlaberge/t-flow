Feature: T-Flow shows how much of the plan's limits is used

  A Claude plan has a limit for every 5 hours and one for the week. Claude Code says how much of each is used,
  in an answer whose shape may change without notice. T-Flow takes what it knows of it, and shows none rather
  than something wrong.

  Rule: Both limits are shown, each with how much is used and when it resets

    Scenario: As Claude Code answered it for a real account
      When Claude Code answers that this much of the plan is used:
        | limit     | used | resets at                 |
        | five_hour | 28   | 2026-12-28T05:40:00+00:00 |
        | seven_day | 40   | 2026-12-29T18:00:00+00:00 |
      Then T-Flow shows this of the plan:
        | limit  | used | resets at                |
        | 5-hour | 28%  | 2026-12-28T05:40:00.000Z |
        | weekly | 40%  | 2026-12-29T18:00:00.000Z |

    Scenario: Before anything of a limit is used, there is no time at which it resets
      When Claude Code answers that this much of the plan is used:
        | limit     | used | resets at                 |
        | five_hour | 0    | null                      |
        | seven_day | 40   | 2026-12-29T18:00:00+00:00 |
      Then T-Flow shows this of the plan:
        | limit  | used | resets at                |
        | 5-hour | 0%   |                          |
        | weekly | 40%  | 2026-12-29T18:00:00.000Z |

  Rule: A limit that is not known is left out, and the other still shown

    Scenario: The account does not have one of them
      When Claude Code answers that this much of the plan is used:
        | limit     | used | resets at                 |
        | seven_day | 40   | 2026-12-29T18:00:00+00:00 |
      Then T-Flow shows this of the plan:
        | limit  | used | resets at                |
        | weekly | 40%  | 2026-12-29T18:00:00.000Z |

    Scenario: Claude Code does not know how much of one is used
      When Claude Code answers that this much of the plan is used:
        | limit     | used | resets at                 |
        | five_hour | null | null                      |
        | seven_day | 40   | 2026-12-29T18:00:00+00:00 |
      Then T-Flow shows this of the plan:
        | limit  | used | resets at                |
        | weekly | 40%  | 2026-12-29T18:00:00.000Z |

  Rule: Nothing is shown where there are no limits, or T-Flow does not understand the answer

    Scenario Outline: <what>
      When Claude Code answers this when it is asked how much of the plan is used:
        """
        <answer>
        """
      Then T-Flow shows nothing of the plan

      Examples:
        | what                                | answer                                                                                                                             |
        | An account with no plan: an API key | { "rate_limits_available": false, "rate_limits": null }                                                                            |
        | Nothing at all                      |                                                                                                                                    |
        | A limit that is not a number        | { "rate_limits_available": true, "rate_limits": { "five_hour": { "utilization": "most", "resets_at": null }, "seven_day": null } } |
        | Another shape altogether            | { "limits": [{ "kind": "session", "percent": 28 }] }                                                                               |
