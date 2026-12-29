Feature: The page of a piece of work shows how full the context of its agent is

  What an agent has before it at once is its context. Up to a million tokens fit in it here.

  Background:
    Given an agent at work on "Rate-limit the events API"

  Scenario: The head of the page says how much of it is full
    Given its agent said that its context holds 230000 of 1000000 tokens
    When the human opens the page of the work
    Then the head of the page says of the context "ctx 23%"

  Scenario: It moves by itself, and falls when the agent makes room
    Given its agent said that its context holds 810000 of 1000000 tokens
    And the human is on the page of the work
    And the head of the page says of the context "ctx 81%"
    When its agent says that its context holds 60000 of 1000000 tokens
    Then the head of the page says of the context "ctx 6%"

  Scenario: The details say it in tokens too
    Given its agent said that its context holds 230000 of 1000000 tokens
    When the human opens the details of the work
    Then the details have these facts:
      | Context | 23% 230k of 1M tokens |

  Scenario: Until the agent has said it, it is not known
    When the human opens the details of the work
    Then the details have these facts:
      | Context | not known yet |
    And the head of the page says nothing of the context
