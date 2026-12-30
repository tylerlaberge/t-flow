Feature: Each repository has an id that is a word, and that no disk takes for another

  A repository is called what its folder is called. Its id is in addresses, and names the folder that its agents read
  their files in. So it holds no character that means something there, and differs from the others by more than the
  case of its letters.

  Here the board is by itself, with no server around it.

  Scenario: Names that differ only in the case of their letters get a number
    When T-Flow is opened in a new repository in each of these folders, one after the other:
      | a/App     |
      | b/app     |
      | c/APP     |
      | d/Straße  |
      | e/STRASSE |
    Then they have these ids, in the same order:
      | App       |
      | app-2     |
      | APP-3     |
      | Straße    |
      | STRASSE-2 |
    And the agents of each read their files in a folder that is no other's

  Scenario: Whatever is no letter and no number is a hyphen, and a name that is nothing else is "repository"
    When T-Flow is opened in a new repository in each of these folders, one after the other:
      | my repo! |
      | ...      |
      | möbel    |
      | a&b=c    |
    Then they have these ids, in the same order:
      | my-repo-   |
      | repository |
      | möbel      |
      | a-b-c      |
