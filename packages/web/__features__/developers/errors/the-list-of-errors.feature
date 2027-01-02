Feature: The human reads in a list what went wrong in T-Flow, and need not look in the terminal

  The status bar opens it. The list has every error since T-Flow was started, or the newest 500 of them.

  Rule: Each error says what T-Flow could not do, why, when, and about which work

    Scenario: The newest comes first
      Given the human discarded the work "CSV export", and T-Flow failed to delete its files
      And there is a branch "tf" already
      And T-Flow failed to add the work "Bump Node to 22"
      And the human is on the board
      When the human opens the list of errors
      Then the list says that these errors are all since T-Flow was started, and at what time that was
      And the list has these errors, in this order, each with the time at which it happened:
        | what T-Flow could not do                                | why                       |
        | T-Flow failed to answer a request.                      | 'refs/heads/tf' exists    |
        | T-Flow could not follow a move through (discard-files). | EACCES: permission denied |

    Scenario: An error leads to its work
      Given work "Bump Node to 22" that failed, whose worktree is gone and cannot be made anew by git
      And the human retried it in vain
      And the human is on the board
      And the human opened the list of errors
      When the human follows the link "Bump Node to 22" of the error
      Then the list of errors is shut
      And the address of the page is that of the work "Bump Node to 22"

    Scenario: One about work that is gone says so, and leads nowhere
      Given the human discarded the work "CSV export", and T-Flow failed to delete its files
      And the human is on the board
      When the human opens the list of errors
      Then the error says "about work that was discarded", and has no link

  Rule: Whoever is to put it right gets all that T-Flow knows

    Background:
      Given there is a branch "tf" already
      And T-Flow failed to add the work "Bump Node to 22"
      And the human is on the board
      And the human opened the list of errors

    Scenario: "Details" shows where in T-Flow an error came from
      Given the details of the error are not in view
      When the human presses "Details" on the error
      Then the details of the error are in view, as T-Flow keeps them

    Scenario: "Copy" puts an error on the clipboard, with its details
      Given the human lets the page use the clipboard
      When the human presses "Copy" on the error
      Then the clipboard has "T-Flow failed to answer a request.", and under it the details that T-Flow keeps of it

  Rule: The list is there for as long as the human wants it

    Background:
      Given there is a branch "tf" already
      And T-Flow failed to add the work "Bump Node to 22"
      And the human is on the board
      And the human opened the list of errors

    Scenario: An error that happens meanwhile is put on top, and is seen with that
      When T-Flow fails to add the work "CSV export"
      Then the list has 2 errors
      And the newest of them has the words "refs/heads/tf/csv-export"
      And the status bar says "2 errors" in the grey of all else

    Scenario: It can still be read while T-Flow is away
      When T-Flow stops
      Then the app has the banner "Link lost"
      And the list has 1 error

    Scenario Outline: <how> shuts it
      When the human <does this>
      Then the list of errors is shut

      Examples:
        | how               | does this                             |
        | Escape            | presses the key "Escape"              |
        | "Close"           | presses "Close" in the list of errors |
        | A click beside it | clicks beside the list of errors      |

  Rule: While it is open, the keys of the view behind it do nothing

    Background:
      Given the human discarded the work "CSV export", and T-Flow failed to delete its files
      And an agent at work on "Bump Node to 22"
      And the human is on the page of the work
      And the human opened the list of errors

    Scenario: Escape shuts the list, and leaves the agent at work
      When the human presses the key "Escape"
      Then the list of errors is shut
      And the agent of the work is still at work, and was not interrupted

    Scenario: The key that adds work adds none
      When the human presses the key "a"
      Then the Add work form is shut
      And the list has 1 error

  Rule: What an error says is text, and nothing else

    Scenario: The details are as T-Flow wrote them, with nothing drawn from them
      Given T-Flow will say that it keeps the error "It failed.", with the details "<img src=x onerror=alert(1)> **loud** [here](https://example.com)"
      And the human is on the board
      And the human opened the list of errors
      When the human presses "Details" on the error
      Then the details of the error say just this: "<img src=x onerror=alert(1)> **loud** [here](https://example.com)"

  Rule: It says what it does not have

    Scenario: How many older errors T-Flow let go
      Given T-Flow will say that it keeps 500 errors, and that it let 3 older ones go
      And the human is on the board
      When the human opens the list of errors
      Then the list has 500 errors
      And the list says that 3 older errors are not kept any more
