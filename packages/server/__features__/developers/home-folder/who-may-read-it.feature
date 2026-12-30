Feature: Nobody but the human may read what is in the home folder

  It holds whole transcripts of agents, and the key of T-Flow.

  Scenario: T-Flow closes it at its start, though the human had it open to others
    Given the home folder has the modes:
      | .             | 755 |
      | flows.yaml    | 644 |
      | settings.yaml | 644 |
    When the human starts T-Flow
    Then the home folder has the modes, among others:
      | .             | 700 |
      | flows.yaml    | 600 |
      | settings.yaml | 600 |
      | key           | 600 |
      | t-flow.db     | 600 |

  Scenario: What a link of the human's leads to is theirs to look after
    Given the settings file is a link to another file, which everybody may read
    When the human starts T-Flow
    Then everybody may still read that other file
