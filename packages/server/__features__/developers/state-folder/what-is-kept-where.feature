Feature: What T-Flow knows is in the home folder, and of a repository it asks for no more than a mark

  What T-Flow knows says which agents run and on what, and holds all that they said. So it is where no commit,
  clone or checkout can bring any of it, and where only the human can read it. The mark is by what T-Flow knows
  the copy of a repository that the human trusts from any other.

  Scenario: The board is in the home folder, and nothing of it is in the repository
    Given T-Flow runs
    When the human adds work described as "Rate-limit the events API"
    Then the home folder has the file "t-flow.db"
    And the home folder has the file "server.json"
    And ".git/t-flow" of the repository has the file "mark", and nothing else
    And ".t-flow" of the repository has the file ".gitignore", and nothing else

  Scenario: The work outlives the repository
    Given work described as "Rate-limit the events API per API key"
    And its agent said "Reading the events controller."
    When T-Flow is stopped, the folder of the repository is deleted, and T-Flow is started in a folder that is in no repository
    Then "Rate-limit the events API per API key" is all the work on the board
    And the session ends with this line:
      | what           | words                          |
      | the agent said | Reading the events controller. |

  Scenario: Nobody but the human may use any of it
    Given only 1 command that begins with "check all" may run at once
    And work whose agent is on the step "Implement"
    And the human attached the file "vitest-dlq.log"
    And its agent wrote "All passing." into the file "proof.log" of its worktree
    When its agent attaches the file "proof.log"
    Then the home folder has the modes, among others:
      | .               | 700 |
      | t-flow.db       | 600 |
      | t-flow.db-wal   | 600 |
      | server.json     | 600 |
      | key             | 600 |
      | files           | 700 |
      | heavy/shell.sh  | 600 |
      | heavy/bin/check | 700 |
    And the home folder has the attached files "vitest-dlq.log" and "proof.log", with the mode 600, each in a folder of its own with the mode 700
    And nobody but the human may use anything in the home folder
    And the folder ".git/t-flow" of the repository has these modes, and nothing else in it:
      | .    | 700 |
      | mark | 600 |
