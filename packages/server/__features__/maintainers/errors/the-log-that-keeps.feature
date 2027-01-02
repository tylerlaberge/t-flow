Feature: The log of T-Flow writes each error to the terminal, and keeps it with its time and its work

  The log is the first thing that T-Flow makes, before there is a server or anybody to tell.

  Rule: It keeps what an error says of itself

    Scenario: An error has what went wrong, why, where it came from, when, and its work
      When the log is told at 09:00:01 of "It could not be stopped.", for the error "gone already", about "work-1"
      Then the log keeps an error of 09:00:01, "It could not be stopped.", with the cause "gone already", about "work-1"
      And its details are all that the error has of where it came from

    Scenario: One without a cause has the message alone
      When the log is told of "It could not be stopped.", and of no cause
      Then the log keeps the error "It could not be stopped.", with no cause, no details and no work

    Scenario: A cause that is no error, but words, is kept as the cause
      When the log is told of "It could not be stopped.", because of the words "gone already"
      Then the log keeps the error "It could not be stopped.", with the cause "gone already" and no details

    Scenario: The details have the error behind an error as well
      When the log is told of "It could not be stopped.", for the error "no answer", which comes from the error "the pipe is shut"
      Then the details that the log keeps have "no answer" and, after it, "the pipe is shut"

  Rule: It lets go of what is too much, and says so

    Scenario Outline: Of <told> errors it keeps the newest <kept>
      When the log is told of <told> errors, which are numbered from 1
      Then the log keeps <kept> of them, from number <told> down to number <last>, and says that it let <dropped> go

      Examples:
        | told | kept | last | dropped |
        | 499  | 499  | 1    | 0       |
        | 500  | 500  | 1    | 0       |
        | 501  | 500  | 2    | 1       |
        | 503  | 500  | 4    | 3       |

    Scenario Outline: A text of <length> characters is kept <how>
      When the log is told of an error with <length> characters of details
      Then the log keeps <kept> characters of the details, and then says: <and says>

      Examples:
        | length | how         | kept  | and says                  |
        | 20000  | whole       | 20000 | nothing                   |
        | 20001  | cut, by one | 20000 | … (1 more characters)     |
        | 50000  | cut         | 20000 | … (30000 more characters) |

  Rule: It always reaches the terminal, and never stops what was going on

    Scenario: The terminal is told of an error whole, as it was before errors were kept
      When the log is told of an error with 50000 characters of details
      Then the terminal is told of that error once, with all its details

    Scenario: Whoever listens hears of each error from then on
      Given the log was told of "The first."
      And somebody listens to the log
      When the log is told of "The second."
      Then they heard of "The second." alone, just as the log keeps it

    Scenario: A listener that fails does no harm, and the others still hear
      Given somebody listens to the log who fails each time
      And somebody listens to the log
      When the log is told of "The pipe is shut."
      Then whoever told the log went on
      And they heard of "The pipe is shut." alone, just as the log keeps it
      And the log keeps 1 error
