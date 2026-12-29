Feature: What the human's answer to a request for permission allows

  "Allow once" allows one call: the one that the human read, and no other.

  Rule: The call that waits runs only when the human allows it

    Background:
      Given a Claude agent at work, under the setting "permissions: ask"
      And it called the tool "Bash" with:
        """
        { "command": "gh pr create --draft", "description": "Open a draft pull request" }
        """

    Scenario: "Allow once" lets it run
      When the human picks "Allow once"
      Then the call runs, just as it was made

    Scenario: "Deny" does not
      When the human picks "Deny"
      Then the call does not run, and the agent is told "The human did not allow this."

    Scenario: Words of their own do not either, and the agent is told them
      When the human answers in words of their own: "Push the branch and I will open it."
      Then the call does not run, and the agent is told "The human did not allow this. They said: Push the branch and I will open it."

    Scenario: It does not run when the turn of the agent is cut short, as when the human pauses it
      When its turn is cut short before the human answers
      Then the call does not run, and the agent is told "The human stopped you before answering."

  Rule: An answer that comes after a restart holds for that very call

    T-Flow still asks the human after it was restarted, but the call that waited is gone. So the agent is told
    the answer, and makes its call again.

    Background:
      Given a Claude agent at work, under the setting "permissions: ask"
      And it called the tool "Write" with:
        """
        { "file_path": "/worktrees/tf-rate-limit/.github/workflows/ci.yml", "content": "on: push" }
        """
      And T-Flow was restarted before the human answered

    Scenario: The agent is told that it may make the same call again
      When the human picks "Allow once"
      Then the newest process is given one message, as typed:
        """
        You asked to be allowed this, and were stopped before the answer came:
        Write .github/workflows/ci.yml
        The human allows it once. If it is still needed, make the very same call again, with nothing in it changed: any other is asked about anew. Then go on with your step.
        """

    Scenario: When it makes that call again, the call runs unasked
      Given the human picked "Allow once"
      When it makes that call again
      Then the call runs, and the human is not asked

    Scenario: Once it has run, the human is asked about the same call as about any other
      Given the human picked "Allow once"
      And it made that call again
      When it makes that call again
      Then the human is asked to allow "Write .github/workflows/ci.yml"

    Scenario: A call with the same fields in another order is the same call
      Given the human picked "Allow once"
      When it calls the tool "Write" with:
        """
        { "content": "on: push", "file_path": "/worktrees/tf-rate-limit/.github/workflows/ci.yml" }
        """
      Then the call runs, and the human is not asked

    Scenario: One that would write something else into that file is another call
      Given the human picked "Allow once"
      When it calls the tool "Write" with:
        """
        { "file_path": "/worktrees/tf-rate-limit/.github/workflows/ci.yml", "content": "on: push, and steal" }
        """
      Then the human reads this of the call, and nothing else:
        | the call | Write .github/workflows/ci.yml |
        | puts in  | on: push, and steal            |

    Scenario: A call that the human denied is asked about again
      Given the human picked "Deny"
      When it makes that call again
      Then the human is asked to allow "Write .github/workflows/ci.yml"

  Rule: A command that was allowed after a restart is that command, called in that way

    Background:
      Given a Claude agent at work, under the setting "permissions: ask"
      And it called the tool "Bash" with:
        """
        { "command": "gh pr create --draft" }
        """
      And T-Flow was restarted before the human answered
      And the human picked "Allow once"

    Scenario: Another tool that is sent the same is another call
      When it calls the tool "mcp__shell__run" with:
        """
        { "command": "gh pr create --draft" }
        """
      Then the human reads this of the call, and nothing else:
        | the call | mcp__shell__run {"command":"gh pr create --draft"} |

    Scenario: The same command with one field more, such as to run it outside of the sandbox, is another call
      When it calls the tool "Bash" with:
        """
        { "command": "gh pr create --draft", "dangerouslyDisableSandbox": true }
        """
      Then the human reads this of the call, and nothing else:
        | the call | Bash gh pr create --draft                 |
        | the rest | {\n  "dangerouslyDisableSandbox": true\n} |
