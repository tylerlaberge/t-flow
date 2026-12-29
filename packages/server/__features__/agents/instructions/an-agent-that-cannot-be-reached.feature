Feature: What does not reach an agent comes back to T-Flow, and is not lost

  An agent works in the worktree of its work. Where that is gone, or the whole repository is, no agent can be
  started. What it was to be told then comes back, for T-Flow to keep until the work is taken up again.

  Rule: Without its worktree an agent is not started, and has failed with what it did not hear

    Background:
      Given the worktree of "work-1" is gone

    Scenario: An instruction comes back as it was
      When T-Flow tells the agent of "work-1": "Go on."
      Then no agent was started
      And the agent of "work-1" has failed with "Its worktree is gone.", and did not hear this:
        """
        Go on.
        """

    Scenario: A message comes back as words of the human
      When the human writes to the agent of "work-1": "Well?"
      Then no agent was started
      And the agent of "work-1" has failed with "Its worktree is gone.", and did not hear this:
        """
        The human wrote this to you while you could not be reached: Well?
        """

    Scenario: An answer comes back with the question that it answers
      When the human answers the question "Which key?" of the agent of "work-1" with "The one of KMS."
      Then no agent was started
      And the agent of "work-1" has failed with "Its worktree is gone.", and did not hear this:
        """
        You asked the human: "Which key?"

        The answer could not reach you when it came. It was: The one of KMS.

        Go on with your step.
        """

    Scenario: An order to stop has nothing in it that could come back
      When T-Flow has the agent of "work-1" stop
      Then no agent was started
      And the agent of "work-1" has not failed, and nothing comes back

  Rule: Where the whole repository has just gone, the agent has not failed

    Scenario: T-Flow finds that out only when it is about to start the agent
      Given the repository of "work-1" has just gone
      When the human writes to the agent of "work-1": "Mind the changelog."
      Then no agent was started
      And the agent of "work-1" has not failed, and did not hear this:
        """
        The human wrote this to you while you could not be reached: Mind the changelog.
        """

    Scenario: Once T-Flow knows it, a message comes back at once
      When the human writes to the agent of "work-1", of whose repository T-Flow knows that it is gone: "Mind the changelog."
      Then no agent was started, and no worktree was looked for
      And the agent of "work-1" has not failed, and did not hear this:
        """
        The human wrote this to you while you could not be reached: Mind the changelog.
        """

    Scenario: So does an instruction
      When T-Flow has this for the agent of "work-1", of whose repository it knows that it is gone: "Go on."
      Then no agent was started, and no worktree was looked for
      And the agent of "work-1" has not failed, and did not hear this:
        """
        Go on.
        """

  Rule: An agent whose worktree was deleted while it was here is ended, and told nothing in a folder that is not there

    Scenario: It is to go on after somebody deleted its worktree
      Given T-Flow told the agent of "work-1": "Write it."
      And the worktree of "work-1" was deleted
      When T-Flow tells the agent of "work-1": "Go on."
      Then this happened to the agents, in this order:
        | the agent of "work-1" hears "Write it." |
        | the agent of "work-1" is ended          |
      And the agent of "work-1" has failed with "Its worktree is gone.", and did not hear this:
        """
        Go on.
        """

  Rule: A move that concerns several repositories is followed through in each as that stands

    Scenario: Where the repository is not there, its agent is still ended, and what it was to be told is put off
      Given the repository "switchyard" is there, and the repository "harbor" is not
      When a move leaves it to be done in both that the agent is told "Go on.", and then ended
      Then this is carried out:
        | repository | order                   |
        | switchyard | tell the agent "Go on." |
        | switchyard | end the agent           |
        | harbor     | end the agent           |
      And this is put off until the repository is back:
        | repository | order                   |
        | harbor     | tell the agent "Go on." |
