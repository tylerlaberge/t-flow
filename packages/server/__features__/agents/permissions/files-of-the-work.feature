Feature: Which files are the work's own

  An agent may be let change the files of its work unasked. Those are the files of its worktree,
  but for git's own and Claude Code's settings. A path is judged by where it leads on the disk.

  In a path below, {worktree} stands for the folder of the worktree and {elsewhere} for a folder
  beside it.

  Background:
    Given a worktree that has the file "src/limiter.ts" and the folder ".git"
    And a folder beside it that has the file "secrets.env"

  Scenario Outline: The work's own: <what>
    When an agent wants to change "<path>"
    Then that is a file of the work's own

    Examples:
      | what                                | path                        |
      | a file that is there                | {worktree}/src/limiter.ts   |
      | a file in a folder still to be made | {worktree}/docs/new/plan.md |

  Scenario Outline: Not the work's own: <what>
    When an agent wants to change "<path>"
    Then that is not a file of the work's own

    Examples:
      | what                           | path                                       |
      | a file outside of the worktree | {elsewhere}/secrets.env                    |
      | a path that climbs out of it   | {worktree}/src/../../elsewhere/secrets.env |
      | the worktree itself            | {worktree}                                 |
      | a path that is not whole       | src/limiter.ts                             |
      | a file of git's own            | {worktree}/.git/config                     |
      | the settings of Claude Code    | {worktree}/.claude/settings.json           |

  Rule: A link counts as the place it leads to

    Scenario Outline: Through a link that leads out of the worktree: <what>
      Given the worktree has a link "shared" that leads to "{elsewhere}"
      When an agent wants to change "<path>"
      Then that is not a file of the work's own

      Examples:
        | what                       | path                           |
        | a file that is there       | {worktree}/shared/secrets.env  |
        | a file still to be written | {worktree}/shared/new-file.txt |

    Scenario: A file through a link that stays inside the worktree is the work's own
      Given the worktree has a link "source" that leads to "{worktree}/src"
      When an agent wants to change "{worktree}/source/limiter.ts"
      Then that is a file of the work's own

    Scenario: A file of git's own is not the work's own through a link either
      Given the worktree has a link "vcs" that leads to "{worktree}/.git"
      When an agent wants to change "{worktree}/vcs/config"
      Then that is not a file of the work's own
