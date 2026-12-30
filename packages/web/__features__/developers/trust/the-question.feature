Feature: In a repository that the human does not trust yet, the app asks about that before anything else

  An agent runs what a repository brings, and a stranger may have written it. So the app asks over whatever
  view is open, and nothing can be done behind the question.

  Rule: It asks as soon as the app is opened

    Background:
      Given the human does not trust the repository yet

    Scenario: The question says what trusting the repository means, and what to do otherwise
      When the human opens the board
      Then the app asks whether the human trusts the repository, and tells them just this about it:
        """
        Agents will work in quietloop/switchyard, at {its folder}, as Claude Code would: with this repository's instructions, hooks and MCP servers.
        They act with your own rights on this machine. Hooks and MCP servers run by themselves as soon as an agent starts.
        T-Flow asks this once, and not again when these files change.
        """
      And the question says "If you do not trust it, stop T-Flow: t-flow stop"
      And the button "Trust this repository" of the question is on

    Scenario Outline: It asks on <view> too, over what is there
      When the human opens <view>
      Then the app asks whether the human trusts the repository
      And behind the question is the heading "<heading>"

      Examples:
        | view                                 | heading      |
        | the Flows view                       | Flows        |
        | the page of work that does not exist | No such work |

    Scenario: The focus begins on what there is to read, and not on the button
      When the human opens the board
      Then the app asks whether the human trusts the repository
      And the focus is in the question, and not on its button "Trust this repository"

    Scenario: The next stop of the focus is the button
      Given the human is on the board
      And the app asks whether the human trusts the repository
      When the human presses the key "Tab"
      Then the focus is on the button "Trust this repository" of the question

    Scenario: From the button the focus does not leave the question
      Given the human is on the board
      And the app asks whether the human trusts the repository
      And the human went to the button "Trust this repository" with the key "Tab"
      When the human presses the key "Tab"
      Then the focus is in the question, and not on its button "Trust this repository"

    Scenario: Until it is answered it cannot be put away, and nothing can be added
      Given the human is on the board
      And the app asks whether the human trusts the repository
      When the human presses the key "Escape"
      And the human clicks beside the question
      And the human presses the key "a"
      And the human presses the key "?"
      And the human presses the key "Enter"
      Then the app still asks whether the human trusts the repository
      And the Add work form is shut
      And the sheet of keys is shut
      And T-Flow was not told that the human trusts the repository

  Rule: Once the human trusts the repository, it asks no more

    Scenario: The question goes, and work can be added
      Given the human does not trust the repository yet
      And the human is on the board
      When the human answers that they trust the repository
      Then the app does not ask whether the human trusts the repository
      And the human can open the Add work form from the top bar

    Scenario: It does not ask again when the page is loaded again
      Given the human does not trust the repository yet
      And the human is on the board
      And the human answered that they trust the repository, and the question went
      When the human loads the page again
      Then the top bar names the repository "quietloop/switchyard"
      And the app does not ask whether the human trusts the repository

    Scenario: It does not ask again after the next start
      Given the human does not trust the repository yet
      And the human is on the board
      And the human answered that they trust the repository, and the question went
      When T-Flow restarts
      And the human opens the board
      Then the top bar names the repository "quietloop/switchyard"
      And the app does not ask whether the human trusts the repository

    Scenario: The work that waited for the answer is taken up, and the board says so
      Given an agent at work on "CSV export for the delivery log"
      And the human moved the folder of quietloop/switchyard to "moved/switchyard", and started T-Flow there
      And the human is on the board
      And the row "CSV export for the delivery log" does not contain the word "Resumed"
      When the human answers that they trust the repository
      Then "In flight" has the row "CSV export for the delivery log", which says "Agent"
      And the row "CSV export for the delivery log" contains the words "Resumed"
      And the banner "Restored" says each of these:
        | 1 agent resumed |
