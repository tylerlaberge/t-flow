Feature: Each setting of what agents may do is told to the human in a sentence of its own

  The settings file has one word for it. The status bar and the question of trust show that word, and say in
  a sentence what it lets agents do. The one that lets them do everything is drawn as a warning.

  Scenario Outline: "<setting>" is told in words
    When the app tells of the permissions "<setting>"
    Then it calls them "<setting>", and says "<words>"
    And it <warns> with that

    Examples:
      | setting      | warns         | words                                                                                            |
      | auto         | does not warn | Agents do what Claude Code's auto mode finds safe, and ask you when it cannot decide             |
      | accept-edits | does not warn | Agents edit the files of their own worktree, and ask you before a command that changes something |
      | ask          | does not warn | Agents ask you before they change anything                                                       |
      | bypass       | warns         | Agents run with no permission checks: they do anything on this machine without asking you        |
