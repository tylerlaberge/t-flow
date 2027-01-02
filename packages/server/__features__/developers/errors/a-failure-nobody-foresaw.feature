Feature: When T-Flow fails at what the human asked of it, its answer says why

  T-Flow foresees much of what can go wrong, and says so in words of its own. What it does not foresee fails
  with the words of whatever failed: git, the disk. Here the repository has a branch "tf", beside which git can
  make no branch "tf/bump-node-to-22". {beside} stands for the folder that the repository is in.

  Background:
    Given there is a branch "tf" already

  Scenario: The answer has the cause
    When the human adds work described as "Bump Node to 22"
    Then the request is refused with status 500 and the code "internal_error"
    And the refusal begins with "T-Flow failed to do this: git"
    And the refusal has the words "'refs/heads/tf' exists"
    And the refusal does not have the words "terminal"

  Scenario: The answer has the details, for whoever is to put it right
    When the human adds work described as "Bump Node to 22"
    Then the request is refused with status 500 and the code "internal_error"
    And the refusal has details, with the words "'refs/heads/tf' exists" and the places in the code of T-Flow that the error went through

  Scenario: The terminal is told of it as well
    When the human adds work described as "Bump Node to 22"
    Then the request is refused with status 500 and the code "internal_error"
    And T-Flow printed "T-Flow failed to answer a request.", and under it the details of the refusal

  Scenario: A cause of more than 2,000 characters is cut, with how many more there are
    Given a hook of the repository that says 30000 times "x", and fails whenever git makes a worktree
    When the human adds work described as "Bump Node to 22", on the branch "bump-node"
    Then the request is refused with status 500 and the code "internal_error"
    And the refusal has 2000 characters of the cause, and then says how many more there are

  Rule: Opening a repository can fail like that too

    Scenario: The answer has the details of that
      Given the repository quietloop/ledger in "{beside}/ledger", which T-Flow does not know
      And T-Flow may not write in the folder "{beside}/ledger"
      When the human adds the repository in "{beside}/ledger"
      Then the request is refused with status 409 and the code "cannot_open"
      And the refusal begins with "T-Flow could not open this repository: EACCES: permission denied"
      And the refusal has details, with the words "EACCES: permission denied" and the places in the code of T-Flow that the error went through

  Rule: What T-Flow foresees is no error: it has no details, and T-Flow keeps none

    Scenario: A branch that exists
      When the human adds work described as "Bump Node to 22", on the branch "tf"
      Then the request is refused with status 409 and the code "branch_exists"
      And the refusal has no details
      And T-Flow keeps no errors

    Scenario: A folder that is in no repository
      Given a folder "{beside}/notes" that is in no repository
      When the human adds the repository in "{beside}/notes"
      Then the request is refused with status 409 and the code "cannot_open"
      And the refusal has no details
      And T-Flow keeps no errors
