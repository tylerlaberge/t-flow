Feature: The note that the server leaves is read with care

  The T-Flow that runs notes its process and its address in "server.json" of the home folder, for the commands
  that come after it. Whoever is at that address is shown the key of T-Flow, and "t-flow stop" ends that process.
  So a note is taken for one only if it can be that of a server.

  Scenario Outline: One with an address of this machine is, such as <address>
    Given "server.json" of the home folder says that the server is at "<address>", and is the process 4242
    Then T-Flow reads that a server is noted, at that address and with that process

    Examples:
      | address               |
      | http://localhost:4317 |
      | http://127.0.0.1:4317 |
      | http://[::1]:4317     |

  Scenario Outline: One with <what> is not
    Given "server.json" of the home folder says that the server is at "<address>", and is the process 4242
    Then T-Flow reads that no server is noted

    Examples:
      | what                                    | address                              |
      | another machine                         | http://example.com:4317              |
      | another machine that begins as this one | http://localhost.example.com:4317    |
      | this machine as the name of a user      | http://localhost:4317@example.com:80 |
      | a user and a password                   | http://dana:secret@localhost:4317    |
      | an address that is encrypted            | https://localhost:4317               |
      | no port                                 | http://localhost                     |
      | a file                                  | file:///etc/passwd                   |
      | what is no address                      | not an address                       |

  Scenario Outline: One with the process <process> is not, which is <what>
    Given "server.json" of the home folder says that the server is at "http://localhost:4317", and is the process <process>
    Then T-Flow reads that no server is noted

    Examples:
      | process       | what                       |
      | 0             | none                       |
      | 1             | the system itself          |
      | -1            | none                       |
      | 1.5           | none                       |
      | 1099511627776 | more than any system gives |

  Scenario Outline: Where the file <what>, no server is noted
    Given "server.json" of the home folder <is or says>
    Then T-Flow reads that no server is noted

    Examples:
      | what          | is or says                   |
      | is not there  | is not there                 |
      | is no JSON    | says "at localhost"          |
      | says too little | says "{\"pid\": 4242}"     |
