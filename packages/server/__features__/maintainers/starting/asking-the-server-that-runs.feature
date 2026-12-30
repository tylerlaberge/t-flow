Feature: A start has the T-Flow that runs open the repository, and waits for that

  "t-flow start" asks the T-Flow that runs to put the repository on the board. Its board may be large, and may
  have to be moved first. What a program in Node usually asks with gives up after five minutes. And where a
  start only wants to know whether a T-Flow is there at all, it gives that two seconds.

  Scenario: It waits for as long as that takes
    Given a T-Flow that runs, and answers after 2500 milliseconds that it opened no repository
    And whatever Node usually asks with gives up after 100 milliseconds
    When it is asked to open "/code/switchyard"
    Then it has answered that it opened no repository, and has nothing to tell

  Scenario: The repository is asked for once, by its folder, letter for letter
    Given a T-Flow that runs, and answers after 0 milliseconds that it opened no repository
    When it is asked to open "/code/möbel"
    Then it was sent just this: 'POST /api/repositories {"directory":"/code/möbel"}'

  Scenario: What it refuses is said in its own words
    Given a T-Flow that runs, and refuses all with "It is a symbolic link."
    When it is asked to open "/code/möbel"
    Then the start fails with "It is a symbolic link."
    And it does not count as one that answers

  Scenario: When it has gone away meanwhile, that is said
    Given a T-Flow that ran, and has ended
    When it is asked to open no repository
    Then the start fails, and says that T-Flow did not answer
