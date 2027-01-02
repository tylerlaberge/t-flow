Feature: Where the human asked for something that T-Flow failed at, the app says why

  T-Flow does not foresee everything that can go wrong. What it did not foresee it tells in the words of whatever
  failed, and the rest of what it knows is a click away.

  Rule: The cause is in view, and the details are a click away

    The repository has a branch "tf", beside which git can make no branch "tf/bump-node-to-22".

    Background:
      Given there is a branch "tf" already
      And the human is in the Add work form
      And the human described the work as "Bump Node to 22"

    Scenario: The form has what git said, and does not send the human to the terminal
      When the human starts the work
      Then the Add work form has among the words of what went wrong:
        | T-Flow failed to do this: git |
        | 'refs/heads/tf' exists        |
      And the Add work form does not say "terminal"
      And the box "Describe the work" of the form says "Bump Node to 22"

    Scenario: "Details" shows where in T-Flow it came from, and puts that away again
      Given the human started the work
      And the details of what went wrong are not in view
      When the human presses "Details" beside what went wrong
      Then the details of what went wrong are in view, with "'refs/heads/tf' exists" and the places in the code of T-Flow
      When the human presses "Details" beside what went wrong
      Then the details of what went wrong are not in view

    Scenario: "Copy" puts what went wrong on the clipboard, with its details, which need not be open
      Given the human lets the page use the clipboard
      And the human started the work
      When the human presses "Copy" beside what went wrong
      Then the clipboard has what the form says went wrong, and under it the details that T-Flow keeps of it

    Scenario: The same form starts the work, once the cause is gone
      Given the human started the work
      And the Add work form has among the words of what went wrong:
        | 'refs/heads/tf' exists |
      And the branch "tf" was renamed to "old"
      When the human starts the work
      Then the Add work form is shut
      And "In flight" has the row "Bump Node to 22", which says "Agent"

  Rule: It is the same in each place where the human asks something of T-Flow

    Here the disk of T-Flow is full, so that it fails at whatever the human has it do.

    Scenario: The link of new work
      Given the default flow takes a link
      And the human is in the Add work form
      And T-Flow fails from now on with "ENOSPC: no space left on device, write"
      When the human gives the link "https://github.com/quietloop/switchyard/issues/412"
      Then the Add work form says what went wrong: "T-Flow failed to do this: ENOSPC: no space left on device, write"
      And there "Details" shows the details that T-Flow sent, and "Copy" puts both on the clipboard

    Scenario: A repository to add
      Given the human is in the Add work form
      And T-Flow fails from now on with "ENOSPC: no space left on device, write"
      And a folder "notes" beside "switchyard", which is in no repository
      When the human adds the repository in "notes" from the form
      Then the question for the folder says what went wrong: "T-Flow failed to do this: ENOSPC: no space left on device, write"
      And there "Details" shows the details that T-Flow sent, and "Copy" puts both on the clipboard

    Scenario: The question of trust
      Given the human does not trust the repository yet
      And the human is on the board
      And T-Flow fails from now on with "ENOSPC: no space left on device, write"
      When the human presses "Trust this repository" in the question
      Then the question of trust says what went wrong: "T-Flow failed to do this: ENOSPC: no space left on device, write"
      And there "Details" shows the details that T-Flow sent, and "Copy" puts both on the clipboard

    Scenario: A decision at a gate
      Given work that waits at the gate "Approve the plan"
      And the human is on the page of the work
      And T-Flow fails from now on with "ENOSPC: no space left on device, write"
      When the human presses "Approve" under the handoff
      Then the decision says what went wrong: "T-Flow failed to do this: ENOSPC: no space left on device, write"
      And there "Details" shows the details that T-Flow sent, and "Copy" puts both on the clipboard

    Scenario: A step that is the human's alone
      Given work that waits at the gate "Merge"
      And the human is on the page of the work
      And T-Flow fails from now on with "ENOSPC: no space left on device, write"
      When the human presses "Mark as done" under the handoff
      Then the decision says what went wrong: "T-Flow failed to do this: ENOSPC: no space left on device, write"
      And there "Details" shows the details that T-Flow sent, and "Copy" puts both on the clipboard

    Scenario: A message to an agent
      Given an agent at work on "Bump Node to 22"
      And the human is on the page of the work
      And T-Flow fails from now on with "ENOSPC: no space left on device, write"
      When the human tries to send "Use the LTS." from the box
      Then the session says what went wrong: "T-Flow failed to do this: ENOSPC: no space left on device, write"
      And there "Details" shows the details that T-Flow sent, and "Copy" puts both on the clipboard
      And the box to write to the agent has "Use the LTS." in it

    Scenario: A flow to add
      Given the human is in the Add a flow form
      And T-Flow fails from now on with "ENOSPC: no space left on device, write"
      When the human describes in the form "A bug fix. I look the fix over."
      Then the Add a flow form says what went wrong: "T-Flow failed to do this: ENOSPC: no space left on device, write"
      And there "Details" shows the details that T-Flow sent, and "Copy" puts both on the clipboard
