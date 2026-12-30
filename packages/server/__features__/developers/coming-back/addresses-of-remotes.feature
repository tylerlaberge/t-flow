Feature: Two remotes lead to the same repository, however each is written

  Whoever clones a repository writes its address in one way or another. T-Flow says no more by this than that
  the addresses lead to the same place: whoever has a repository can write any address in it.

  Scenario Outline: "<address>" leads to quietloop/switchyard on GitHub
    When T-Flow compares the remotes "git@github.com:quietloop/switchyard.git" and "<address>"
    Then the two lead to the same repository

    Examples:
      | address                                                 |
      | git@github.com:quietloop/switchyard.git                 |
      | git@github.com:quietloop/switchyard                     |
      | github.com:quietloop/switchyard.git                     |
      | https://github.com/quietloop/switchyard                 |
      | https://github.com/quietloop/switchyard.git             |
      | https://github.com/quietloop/switchyard/                |
      | https://dana:secret@github.com/quietloop/switchyard.git |
      | https://GitHub.com/QuietLoop/Switchyard                 |
      | ssh://git@github.com/quietloop/switchyard.git           |
      | ssh://git@github.com:22/quietloop/switchyard.git        |
      | git://github.com/quietloop/switchyard.git               |

  Scenario Outline: "<address>" does not, since <why>
    When T-Flow compares the remotes "git@github.com:quietloop/switchyard.git" and "<address>"
    Then the two lead to different repositories

    Examples:
      | address                                              | why                                |
      | git@gitlab.com:quietloop/switchyard.git              | the site is another                |
      | git@github.com:somebody/switchyard.git               | the owner is another               |
      | git@github.com:quietloop/switchyard-2.git            | the name is another                |
      | git@github.com:quietloop/switchyard/more.git         | the path goes on                   |
      | /github.com/quietloop/switchyard.git                 | it is a folder of this machine     |
      | https://github.com.evil.example/quietloop/switchyard | the site only begins like GitHub   |
      | https://github.com@evil.example/quietloop/switchyard | GitHub is the name of a user there |
      | https://                                             | it names no site                   |
      |                                                      | there is none                      |

  Rule: One that is a path leads to the folder that it names, from the repository that has it

    Scenario Outline: "<one>" in <its repository>, and "<other>" in <the other>: <they are>
      When T-Flow compares the remote "<one>" of a repository in "<its repository>" and "<other>" of one in "<the other>"
      Then the two lead to <they are>

      Examples:
        | one                       | its repository   | other                        | the other         | they are               |
        | /srv/switchyard.git       | /code/switchyard | file:///srv/switchyard       | /code/switchyard  | the same repository    |
        | ../remotes/switchyard.git | /code/switchyard | /code/remotes/switchyard.git | /code/switchyard  | the same repository    |
        | ../remotes/switchyard.git | /code/switchyard | ../remotes/switchyard.git    | /other/switchyard | different repositories |
