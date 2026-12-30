Feature: The human says once that they trust a repository

  From then on agents run in it. T-Flow does not ask again when the files of the repository change: the human
  looks at such a change as at any code that they are about to run.

  Rule: The word of the human opens the repository

    Scenario: What was refused can be done
      Given the human does not trust the repository yet
      And T-Flow refused to take the work "Write a greeting" for that
      When the human trusts the repository
      And the human adds work described as "Write a greeting"
      Then the work is called "Write a greeting"
      And its agent is working

    Scenario: They are asked no more, and told no more of what it brings
      Given the human does not trust the repository yet
      And the repository has a hook in ".claude/settings.json" that runs "./bin/welcome.sh" at "SessionStart"
      When the human trusts the repository
      Then quietloop/switchyard is trusted, with nothing told of what it brings
      And the answer to the human says the same of the repository

    Scenario: The app is told, wherever it is open
      Given the human does not trust the repository yet
      And the app listens to what changes
      When the human trusts the repository
      Then the app is told that the repository is trusted

    Scenario: To say so again changes nothing
      Given an agent at work on "CSV export for the delivery log"
      When the human trusts the repository
      Then its agent is working
      And the work does not say that it was taken up again
      And its agent goes on

    Scenario: It takes the key, so no agent can say so with a plain request
      Given the human does not trust the repository yet
      When a caller without the key says that the human trusts the repository
      Then the request is refused with status 401 and the code "no_key"
      And quietloop/switchyard is not trusted

  Rule: T-Flow does not ask again

    Scenario: Not after a restart
      Given the human trusted the repository after T-Flow started
      When T-Flow restarts
      Then quietloop/switchyard is trusted, with nothing told of what it brings
      And T-Flow printed that the repository is not trusted yet once in all, at its first start

    Scenario: Not after a crash
      Given the human trusted the repository after T-Flow started
      When T-Flow is killed, and starts again
      Then quietloop/switchyard is trusted, with nothing told of what it brings
      And T-Flow printed that the repository is not trusted yet once in all, at its first start

    Scenario: Not when the repository brings something else by now
      Given the human trusted the repository after T-Flow started
      And the repository has a hook in ".claude/settings.json" that runs "./bin/welcome.sh" at "SessionStart"
      When T-Flow restarts
      Then quietloop/switchyard is trusted, with nothing told of what it brings

  Rule: The human trusts one copy, and every worktree of that

    Scenario: A clone of it is not trusted, though every file of the folder was committed
      Given the human trusted the repository after T-Flow started
      And every file in the folder of the repository was committed, those that git ignores too
      When the human types "t-flow start" in a clone of the repository
      Then the clone is not trusted
      And quietloop/switchyard is trusted, with nothing told of what it brings

    Scenario: A copy of its folder is not trusted, though git's own folder is in it
      Given the human trusted the repository after T-Flow started
      When the human types "t-flow start" in a copy of the repository's folder
      Then the copy is not trusted
      And quietloop/switchyard is trusted, with nothing told of what it brings

    Scenario: Another worktree of it is trusted
      Given the human trusted the repository after T-Flow started
      When T-Flow is stopped, and started in another worktree of the repository
      Then the repository is trusted there too
