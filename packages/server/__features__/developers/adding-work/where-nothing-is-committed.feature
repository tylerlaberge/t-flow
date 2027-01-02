Feature: Work for a repository that has no commits yet is refused, with what to do about it

  A branch has to start from a commit. Until there is one, no agent can work in the repository.

  Rule: The human is told that the repository has none, and what to do

    Scenario: The refusal says it in the words of the human, and not in those of git
      Given the repository has no commits yet
      When the human adds work described as "Say hello"
      Then the request is refused with status 409 and the code "no_commits", and says "This repository has no commits yet, and an agent's branch has to start from one. Make a first commit, then add the work again."

    Scenario: It says the same where the human named the branch
      Given the repository has no commits yet
      When the human adds work described as "Say hello", on the branch "hello"
      Then the request is refused with status 409 and the code "no_commits", and says "This repository has no commits yet, and an agent's branch has to start from one. Make a first commit, then add the work again."

    Scenario: It says the same where the work comes from a link
      Given the default flow takes a link
      And the repository has no commits yet
      When the human adds work from the link "https://github.com/quietloop/switchyard/issues/412"
      Then the request is refused with status 409 and the code "no_commits", and says "This repository has no commits yet, and an agent's branch has to start from one. Make a first commit, then add the work again."

    Scenario: Nothing of the work is left behind
      Given the repository has no commits yet
      When the human adds work described as "Say hello"
      Then the request is refused with status 409 and the code "no_commits"
      And there is no work on the board
      And the repository has no branch, and no worktree but the human's own

    Scenario: A file that is called HEAD, as git calls the last commit, is not taken for one
      Given the repository has no commits yet
      And the repository has the file "HEAD", which says "Meetings with the head of delivery."
      When the human adds work described as "Say hello"
      Then the request is refused with status 409 and the code "no_commits"
      And the repository has no branch, and no worktree but the human's own

    Scenario: It is no error of T-Flow's: it has no details, and T-Flow keeps none
      Given the repository has no commits yet
      When the human adds work described as "Say hello"
      Then the request is refused with status 409 and the code "no_commits"
      And the refusal has no details
      And T-Flow keeps no errors

  Rule: A first commit is all that it takes

    Background:
      Given the repository has no commits yet

    Scenario: The same work is taken after it, with the file that was sent for it, and with no restart
      Given the human was told that there are no commits for the work "Say hello", with the file "vitest-dlq.log"
      And the human made a first commit
      When the human adds that same work again
      Then the work is called "Say hello"
      And the work is on the branch "tf/say-hello"
      And git has that branch, at the current commit of "main"
      And the work says that it has 1 files, and they are:
        | file           | added by | in the stage |
        | vitest-dlq.log | you      |              |

    Scenario: T-Flow says of the repository that it is ready after it, with no restart
      Given T-Flow says this of git in each repository:
        | id         | is well | and says                                             |
        | switchyard | no      | git worktrees need a first commit in this repository |
      When the human makes a first commit
      Then T-Flow soon says of git that it is well: "git worktrees ready"

  Rule: It is the branch which is checked out that has to have a commit

    Scenario: A branch without any is named, where the repository has commits on another
      Given the human checked out a new branch "docs", with nothing committed on it
      When the human adds work described as "Say hello"
      Then the request is refused with status 409 and the code "no_commits", and says "The branch docs has no commits yet, and an agent's branch has to start from one. Make a first commit on it or check out another branch, then add the work again."

    Scenario: A branch that git cannot read is not said to have no commits
      Given the file in which git has the last commit of "main" is damaged
      When the human adds work described as "Say hello"
      Then the request is refused with status 500 and the code "internal_error"
      And the refusal begins with "T-Flow failed to do this: git"
      And the refusal does not have the words "no commits"
