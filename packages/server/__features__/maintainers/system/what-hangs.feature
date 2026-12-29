Feature: What hangs holds up nobody else

  A disk may never answer: a network drive that lost its network does not even say so. One T-Flow serves every
  repository of the developer, so what waits for one such disk must not keep the others waiting.

  Rule: What a move leaves to be done is done in each repository by itself

    Scenario: The agents of the others are told at once, and the human waits for five seconds at most
      Given the repositories "asked", "hangs" and "other" are there, and nothing in "hangs" ever comes to an end
      When the human makes a move in "asked" that leaves it to be done in all three that the agent is told "Go on.", and then ended
      Then this was carried out:
        | repository | order                   |
        | asked      | tell the agent "Go on." |
        | asked      | end the agent           |
        | other      | tell the agent "Go on." |
        | other      | end the agent           |
      And the human still waits after 4.9 seconds, and no more after 5

  Rule: Files on the other disks can still be read

    Node reads files on four threads, unless it is told of more before it reads the first. A read that never
    ends keeps its thread: four of them would leave none.

    Scenario: A program that has its threads as T-Flow has reads a file while twelve reads hang
      Given a program that begins as T-Flow does, and then has 12 reads that never end
      When it reads a file that holds "it is read"
      Then it has read "it is read" within 1.5 seconds
      And it does not pass on to what it starts how many threads it has

  Rule: A program that T-Flow runs has a time limit

    Scenario: One that takes too long is ended, and has failed
      When T-Flow runs a program that takes 30 seconds, and gives it 0.2 seconds
      Then the program has failed with the exit code 124
      And T-Flow waited for less than 3 seconds
