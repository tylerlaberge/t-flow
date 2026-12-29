Feature: What an agent runs of a program is as ever, though some of its commands are heavy

  T-Flow puts a small program of its own before each program that has heavy commands. It lets through what is
  not heavy, and has the rest wait for its turn.

  Here the program "greet" prints each word that it is given in angle brackets. The heavy commands are "greet
  loudly", and "missing", a program that the machine does not have. T-Flow does not run, so a heavy command
  would get no turn. The folder of T-Flow has a space and an apostrophe in its name.

  Scenario: What is not heavy runs at once, with every word just as the agent wrote it
    When an agent runs:
      """
      greet 'a  b' '*' "it's" '' '$HOME'
      """
    Then it prints:
      """
      <a  b><*><it's><><$HOME>
      """

  Scenario: A command that only begins with the same letters is not heavy
    When an agent runs:
      """
      greet loudlyish
      """
    Then it prints:
      """
      <loudlyish>
      """

  Scenario: Of a program that is not there, the agent is told as by any shell
    When an agent runs:
      """
      missing || echo "exit $?"
      """
    Then it prints:
      """
      exit 127
      missing: command not found
      """

  Rule: What a heavy command starts itself is part of it, and asks for no turn

    Scenario: A heavy command inside of another runs at once
      When a heavy command whose turn has come runs:
        """
        greet loudly you
        """
      Then it prints:
        """
        <loudly><you>
        """

    Scenario: An agent's command is no part of the one that T-Flow was started by
      Given T-Flow itself was started by a heavy command
      When an agent runs:
        """
        echo "its turn has come: <$T_FLOW_HAS_TURN>"
        """
      Then it prints:
        """
        its turn has come: <>
        """
