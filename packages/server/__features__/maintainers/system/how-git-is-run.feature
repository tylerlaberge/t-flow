Feature: Git goes to a repository by itself, and fetches nothing unless it is to

  T-Flow asks git things of a repository before the human trusts it, and of repositories on disks that may not
  answer.

  Rule: Git is never started in the folder of a repository

    Node waits until a program has begun, and so until the folder that it begins in has answered. On a network
    drive that lost its network that is for ever, and for the whole server.

    Scenario: It begins in "/", and is told where to go
      When T-Flow asks git "rev-parse HEAD" of the repository in "/Volumes/away/switchyard"
      And T-Flow has git do "worktree add /elsewhere" in the repository in "/Volumes/away/switchyard"
      Then it starts these commands, in this order:
        | command                                                 | begins in |
        | git -C /Volumes/away/switchyard rev-parse HEAD          | /         |
        | git -C /Volumes/away/switchyard worktree add /elsewhere | /         |

  Rule: Git may fetch only where it is asked to

    The config of a repository says how to fetch, and may name a program for it.

    Scenario: Not when it is asked something
      When T-Flow asks git "rev-parse HEAD" of the repository in "/repo"
      Then git may use no protocol, and may not fetch what a partial clone lacks

    Scenario: Not when it changes something
      When T-Flow has git do "worktree remove /worktree" in the repository in "/repo"
      Then git may use no protocol, and may not fetch what a partial clone lacks

    Scenario: It may when it makes a worktree, which may need what a partial clone lacks
      When T-Flow has git do "worktree add /worktree" in the repository in "/repo", and lets it fetch for that
      Then nothing keeps git from fetching
