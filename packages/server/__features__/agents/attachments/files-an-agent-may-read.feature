Feature: The files of a repository are there for its own agents to read, and for no others

  T-Flow keeps every attached file in a folder of its own. An agent may not read that. For the agents of
  each repository there is a folder beside it, with the files of their repository alone.

  Scenario: A file is in the folder of its repository's agents, and not in that of another's
    Given T-Flow keeps the file "log.txt", which says "ok"
    When an agent of "switchyard" is to read it
    Then the agent is told a place in the folder of the agents of "switchyard", where it reads "ok"
    And the folder of the agents of "ledger" is empty

  Scenario: It takes no room twice, and is for the developer's own account alone
    Given T-Flow keeps the file "log.txt", which says "ok"
    When an agent of "switchyard" is to read it
    Then what the agent is told of is the very file that T-Flow keeps, and not a copy
    And nobody but the developer's own account may read or write it

  Scenario: It is gone from both places once it is thrown away
    Given T-Flow keeps the file "log.txt", which says "ok"
    And an agent of "switchyard" is to read it
    When the file is thrown away
    Then neither T-Flow nor the agents of "switchyard" have it any more
