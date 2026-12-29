Feature: At a gate the human sees what the agent handed over

  The page of the work has a tab for it, "Handoff". At a gate that is the tab that opens.

  Scenario: It is headed by the gate that it waits at, and by the title that the agent gave it
    Given work whose agent is on the step "Write the plan"
    And its agent handed over "Plan: rate-limit the events API per API key"
    When the human opens the page of the work
    Then the handoff is headed "Handoff · Plan · Approve the plan"
    And the title of the handoff is "Plan: rate-limit the events API per API key"
    And the open tab says "Agent handed off"
    And the open tab says "cycle 1"

  Scenario: It arrives while the human looks on, with no need to load the page again
    Given work whose agent is on the step "Write the plan"
    And the human is on the page of the work
    When its agent hands over "Plan: rate-limit the events API per API key"
    Then the title of the handoff is "Plan: rate-limit the events API per API key"
    And under the handoff are these buttons:
      | Request changes |
      | Approve         |

  Rule: The summary of the agent is drawn from its Markdown

    Scenario: Headings, bold words, code, lists and tables are drawn as such
      Given work whose agent is on the step "Write the plan"
      And its agent handed over "Plan", with this summary:
        """
        ## Goal

        Hold `POST /v1/events` to **600 requests a minute** per API key.

        ## Approach

        1. Token bucket in Redis, one bucket per key.
        2. A guard on the events controller only.

        | File | Change |
        |---|---|
        | `rate-limit.guard.ts` | new: the guard and its headers |
        """
      When the human opens the page of the work
      Then the summary has these headings:
        | Goal     |
        | Approach |
      And the summary has "600 requests a minute" in bold
      And the summary has "POST /v1/events" as code
      And the summary has a list of these:
        | Token bucket in Redis, one bucket per key. |
        | A guard on the events controller only.     |
      And the summary has this table:
        | File                | Change                         |
        | rate-limit.guard.ts | new: the guard and its headers |

    Scenario: Markup that an agent wrote into it is neither drawn nor run
      Given an agent at work on "Rate-limit the events API"
      And its agent handed over "Plan", with this summary:
        """
        Before <img src=x onerror="document.title='run'"> after <script>document.title="run"</script>
        """
      When the human opens the page of the work
      Then the summary says "Before"
      And the summary has no picture and no script in it
      And the tab of the browser is titled "(1) Approve the plan · Rate-limit the events API — T-Flow"

  Rule: What came with it is a press away

    Scenario: A link opens in a tab of its own
      Given work whose agent is on the step "Write the plan"
      And its agent handed over "Plan", with these links:
        | label   | link                                                        |
        | plan.md | https://github.com/quietloop/switchyard/blob/tf/412/plan.md |
      When the human opens the page of the work
      Then the handoff has the link "plan.md" to "https://github.com/quietloop/switchyard/blob/tf/412/plan.md", which opens in a tab of its own

    Scenario: A file leads to where it is shown, among the attachments
      Given work whose agent is on the step "Run the code-review agent"
      And its agent wrote "# Findings" into the file "review-findings.md" of its worktree
      And its agent made the recording "recordings/replay.webm" in its worktree
      And its agent handed over "Code review: 3 findings, 2 fixed", with these files of its worktree:
        | review-findings.md     |
        | recordings/replay.webm |
      And the human is on the page of the work
      And the handoff has these files:
        | review-findings.md |
        | replay.webm        |
      When the human presses the file "replay.webm" of the handoff
      Then the tab "Attachments" is open
      And the file that is shown large is "replay.webm"
