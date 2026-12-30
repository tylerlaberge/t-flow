Feature: What T-Flow stores of a Claude agent, to pick it up by

  It is the name of the agent's session, and the counts of tokens and dollars that Claude Code may have kept of
  it: the next process goes on from one of them. That is the count that the process began with, when it is
  killed, and the one that it has come to, when it ends by itself.

  Rule: The counts are those that Claude Code may keep

    Scenario: Of a new agent that has ended no turn there are none
      Given a Claude agent
      When T-Flow tells the Claude agent "Go on."
      Then the counts that T-Flow stores of the agent are:
        | read | written | dollars |

    Scenario: The one that the process began with, and the one that it has come to
      Given a Claude agent that T-Flow picks up, whose work has cost 91000 tokens read, 370 written, and 0.0071 dollars
      And Claude Code has kept one of these counts of it:
        | read  | written | dollars |
        | 91000 | 370     | 0.0071  |
      And a request read 32000 tokens and wrote 4
      When its turn ends, and Claude Code has counted 123000 tokens read, 374 written, and 0.0076 dollars
      Then the counts that T-Flow stores of the agent are:
        | read   | written | dollars |
        | 91000  | 370     | 0.0071  |
        | 123000 | 374     | 0.0076  |

    Scenario: The tokens of a turn that has not ended are in it, and its dollars are not known yet
      Given a Claude agent at work, under the setting "permissions: auto"
      And a request read 91000 tokens and wrote 4
      And its turn ended, and Claude Code had counted 91000 tokens read, 370 written, and 0.0071 dollars
      When a request reads 30000 tokens and writes 10
      Then the counts that T-Flow stores of the agent are:
        | read   | written | dollars |
        | 0      | 0       | 0       |
        | 121000 | 380     | 0.0071  |

  Rule: The next server picks the agent up by what is stored

    Scenario: It reads the session and the counts as they were written
      Given T-Flow stored the session "5b3f2c1a-8d4e-4f6b-9a7c-2e1d0f9b8a6c" of an agent, with these counts:
        | read   | written | dollars |
        | 91000  | 370     | 0.0071  |
        | 153000 | 480     | 0.0078  |
      When T-Flow picks the agent up by that
      Then it is the agent of the session "5b3f2c1a-8d4e-4f6b-9a7c-2e1d0f9b8a6c"
      And the counts that T-Flow stores of the agent are:
        | read   | written | dollars |
        | 91000  | 370     | 0.0071  |
        | 153000 | 480     | 0.0078  |

    Scenario Outline: From <what> the agent begins anew
      Given T-Flow stored this of an agent:
        """
        <stored>
        """
      When T-Flow picks the agent up by that, and tells it "Go on."
      Then Claude Code begins a new session

      Examples:
        | what                                          | stored                             |
        | what an agent of another kind left, a puppet  | puppet:work-1                      |
        | a session whose name is none of Claude Code's | {"session":"not-a-uuid","kept":[]} |
