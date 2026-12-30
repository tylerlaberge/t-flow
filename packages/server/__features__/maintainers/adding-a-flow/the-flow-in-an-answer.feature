Feature: The flow is found in what Claude answers

  Claude is asked for the YAML of a flow alone. It may put it in a block of code, or say something
  around it, all the same.

  Scenario: An answer that is the YAML alone is the flow
    When Claude answers:
      """
      flows:
        spike:
          name: Spike
      """
    Then the whole answer is taken for the flow

  Scenario: The flow is what a block of code holds, whatever is said around it
    When Claude answers:
      """
      Here it is:

      ```yaml
      flows:
        spike:
          name: Spike
      ```

      Anything else?
      """
    Then this is taken for the flow:
      """
      flows:
        spike:
          name: Spike
      """

  Scenario: Of several blocks of code, the flow is the one that holds flows
    When Claude answers:
      """
      ```sh
      npm test
      ```

      ```
      flows:
        spike:
          name: Spike
      ```
      """
    Then this is taken for the flow:
      """
      flows:
        spike:
          name: Spike
      """

  Scenario: A block of code inside what the agent is told at a step stays in the flow
    When Claude answers:
      """
      ```yaml
      flows:
        spike:
          name: Spike
          guidance: |
            Run this:
            ```sh
            npm test
            ```
      ```
      """
    Then this is taken for the flow:
      """
      flows:
        spike:
          name: Spike
          guidance: |
            Run this:
            ```sh
            npm test
            ```
      """

  Scenario: With words before it and no block of code, the flow begins at the word "flows"
    When Claude answers:
      """
      Here it is:

      flows:
        spike:
          name: Spike
      """
    Then this is taken for the flow:
      """
      flows:
        spike:
          name: Spike
      """

  Scenario: An answer with nothing in it that looks like a flow is taken whole
    When Claude answers:
      """
      I cannot help with that.
      """
    Then the whole answer is taken for the flow
