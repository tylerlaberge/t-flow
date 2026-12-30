Feature: The flows and the settings are the human's, and no repository's

  T-Flow keeps them in the home folder, "~/.t-flow", for every repository that the human works in. So they
  outlive any copy of a repository, and nothing that comes with one is read in their place: what a ".t-flow"
  folder in a checkout says of flows or settings may have been written by anybody.

  Rule: The flows are those of the home folder

    Scenario: They are read from there, and called by that place
      Given there are no flows yet
      And the file "flows.yaml" of the home folder has the flow "Quick fix" alone
      When the human starts T-Flow
      Then T-Flow has these flows, in this order:
        | flow      |
        | Quick fix |
      And T-Flow says that the flows are in "~/.t-flow/flows.yaml", and that nothing is wrong with the file
      And the repository has no ".t-flow/flows.yaml"

    Scenario: There is no file for them until the human adds the first, and it is for the human alone
      Given there are no flows yet
      And the home folder has no "flows.yaml"
      When the human adds the flow "Quick fix", which Claude wrote
      Then the file "flows.yaml" of the home folder is there, and has the mode 600
      And the repository has no ".t-flow/flows.yaml"

    Scenario: One that the human adds in a repository is there in the next
      Given there are no flows yet
      And the human added the flow "Quick fix", which Claude wrote
      When T-Flow is stopped, and started in quietloop/ledger
      Then T-Flow has the flow "Quick fix" there, and no other
      And T-Flow does not say there that there are no flows

  Rule: What a repository brings of its own changes nothing for the human

    Here the repository has a flow "Theirs" in ".t-flow/flows.yaml", and settings in ".t-flow/settings.yaml" by
    which 40 agents run at once, with the permissions "bypass". Both files are committed. The human has the
    flow "Quick fix", and settings by which 2 agents run at once.

    Background:
      Given the human has flows and settings, and the repository brings its own

    Scenario: The flows and the settings of the human hold
      When the human starts T-Flow
      Then T-Flow has these flows, in this order:
        | flow      |
        | Quick fix |
      And T-Flow says that up to 2 agents may run at once
      And T-Flow says that agents have the permissions "auto"

    Scenario: T-Flow says of each file that it does not read it, and where the human's is
      When the human starts T-Flow
      Then T-Flow printed these lines of files that it does not read, and no other:
        | T-Flow does not read .t-flow/flows.yaml: your flows are in ~/.t-flow/flows.yaml          |
        | T-Flow does not read .t-flow/settings.yaml: your settings are in ~/.t-flow/settings.yaml |

    Scenario: The files of the repository stay as they are
      When the human starts T-Flow
      Then git finds that the files which the repository brings are as they were committed

  Rule: Those that an earlier version of T-Flow read in a repository come along once

    Before, flows and settings were in the checkout of each repository, and T-Flow read them there once the
    human had trusted that. They come along the first time that T-Flow is started there again.

    Scenario: They are the human's from then on, letter for letter, and the files stay where they were
      Given an earlier version of T-Flow was trusted here, and read 3 flows and room for 2 agents in the checkout
      And its flows file begins with the comment "# Ask Dana before changing the first."
      When the human starts T-Flow
      Then the files "flows.yaml" and "settings.yaml" of the home folder are those of the checkout, letter for letter
      And the files of the checkout are as they were
      And T-Flow has 3 flows
      And T-Flow says that up to 2 agents may run at once
      And T-Flow printed the line "Copied .t-flow/flows.yaml and .t-flow/settings.yaml to ~/.t-flow: T-Flow reads them there now."

    Scenario: From a repository that the human did not trust none come along, since anybody may have written them
      Given an earlier version of T-Flow was not trusted here, where the checkout has 3 flows and room for 2 agents
      And the human has settings of their own, which do not say how many agents may run at once
      When the human starts T-Flow
      Then there are no flows, and nothing is wrong with that
      And the home folder has no "flows.yaml"
      And T-Flow says that up to 4 agents may run at once
      And T-Flow printed these lines of files that it does not read, and no other:
        | T-Flow does not read .t-flow/flows.yaml: your flows go in ~/.t-flow/flows.yaml, which is not there yet |
        | T-Flow does not read .t-flow/settings.yaml: your settings are in ~/.t-flow/settings.yaml               |
