Feature: Work is read back from the database as it was kept

  A server may be killed at any moment, and the next one goes on with what it reads. Where a field is lost on the
  way, an agent is told less than it should be, or an answer reaches nobody.

  Rule: What an agent has yet to be told waits with its work

    Scenario: What work in the queue will tell its agent
      Given work by itself, from the link "https://acme.atlassian.net/browse/PAY-123"
      And T-Flow took it up again, with no place for its agent
      When T-Flow keeps the work
      Then it is read back as it was kept
      And what is still to be told to its agent is read back, not marked as words from outside, and begins with "The T-Flow server restarted while you were working."

    Scenario: Words from outside are still marked as such
      Given work by itself, whose agent is on the step "Write it"
      And its agent could not be told "Your last run stopped with an error: /deploy", which are words from outside, and failed with "overloaded"
      When T-Flow keeps the work
      Then it is read back as it was kept
      And what is still to be told to its agent is read back as "Your last run stopped with an error: /deploy", marked as words from outside

    Scenario: Once its agent was told, nothing is left
      Given work by itself, from the link "https://acme.atlassian.net/browse/PAY-123"
      And T-Flow took it up again, with no place for its agent
      And T-Flow kept the work
      When its turn comes, and its agent is told
      And T-Flow keeps the work
      Then it is read back as it was kept
      And nothing is read back that is still to be told to its agent

  Rule: What an agent asks waits with its work

    Scenario: A permission has the whole call, and what the agent's runtime knows it by
      Given work by itself, whose agent is on the step "Write it"
      And its agent asks to be allowed "Write ci.yml", which its runtime knows as "call-7f3a", by a call with all of this:
        | adds                | on: push                    |
        | reason              | It is outside the worktree. |
        | path that is closed | /etc/ci.yml                 |
      When T-Flow keeps the work
      Then it is read back as it was kept
      And its question is read back as "Write ci.yml", which its runtime knows as "call-7f3a", by a call with all of this:
        | adds                | on: push                    |
        | reason              | It is outside the worktree. |
        | path that is closed | /etc/ci.yml                 |
