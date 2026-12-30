Feature: A reached limit holds agents up until it resets, and hardly a moment longer

  Claude says of most limits when they reset. T-Flow watches for that moment, and then has the agents go on.

  Rule: It holds until the time that Claude gave

    Scenario: The limit resets later
      When at 09:00 an agent is refused, since the 5-hour limit is reached, which resets at 10:15
      Then the 5-hour limit holds all agents up until 10:15
      And at 10:14:59.999 it still holds
      And at 10:15 it holds no more

    Scenario: Claude does not say when it resets, so the agents try again after 15 minutes
      When at 09:00 an agent is refused, and Claude says nothing of the limit
      Then a limit that nobody can name holds all agents up until 09:15

    Scenario: It should have reset already, as when two clocks differ, so the agents try again after a minute
      When at 09:00 an agent is refused, since the 5-hour limit is reached, which resets at 08:59:59
      Then the 5-hour limit holds all agents up until 09:01

  Rule: When another agent is refused too, what Claude said last counts, unless it said nothing

    Background:
      Given at 09:00 an agent was refused, since the 5-hour limit is reached, which resets at 10:15

    Scenario: The other is told of the weekly limit
      When at 09:00 another agent is refused, since the weekly limit is reached, which resets at 18:00
      Then the weekly limit holds all agents up until 18:00

    Scenario: The other is told nothing: what is known already stands
      When at 09:00 another agent is refused, and Claude says nothing of the limit
      Then the 5-hour limit holds all agents up until 10:15

    Scenario: The other is told nothing once the first limit has reset: that one counts no more
      When at 10:15 another agent is refused, and Claude says nothing of the limit
      Then a limit that nobody can name holds all agents up until 10:30

  Rule: T-Flow finds that it is over by itself

    Scenario: Not before the moment
      Given at 09:00 an agent was refused, since the 5-hour limit is reached, which resets at 10:15
      And T-Flow watches for its end from 09:00 on
      When the time comes to 10:14:59.999
      Then T-Flow has found 0 times that it is over

    Scenario: At the very moment
      Given at 09:00 an agent was refused, since the 5-hour limit is reached, which resets at 10:15
      And T-Flow watches for its end from 09:00 on
      When the time comes to 10:15
      Then T-Flow has found 1 time that it is over

    Scenario: At once, when the limit had reset before T-Flow started
      Given at 09:00 an agent was refused, since the 5-hour limit is reached, which resets at 09:05
      And T-Flow watches for its end from 10:00 on
      When the time comes to 10:00
      Then T-Flow has found 1 time that it is over

    Scenario: Within a minute after the computer woke, when it slept through that moment
      Given at 09:00 an agent was refused, since the 5-hour limit is reached, which resets at 10:15
      And T-Flow watches for its end from 09:00 on
      And the computer slept until 17:00
      When the time comes to 17:01
      Then T-Flow has found 1 time that it is over

    Scenario: Again every minute while the agents do not go on
      Given at 09:00 an agent was refused, since the 5-hour limit is reached, which resets at 09:01
      And T-Flow watches for its end from 09:00 on
      When the time comes to 09:03
      Then T-Flow has found 3 times that it is over

    Scenario: No more once they went on
      Given at 09:00 an agent was refused, since the 5-hour limit is reached, which resets at 09:01
      And T-Flow watches for its end from 09:00 on
      And the time came to 09:03
      And T-Flow had the agents go on
      When the time comes to 09:13
      Then T-Flow has found 3 times that it is over
