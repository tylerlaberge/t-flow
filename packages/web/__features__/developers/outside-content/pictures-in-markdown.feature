Feature: A picture in what an agent wrote is a link, and nobody fetches it

  An agent may have read what a stranger wrote. An address of a picture can carry out what the agent
  knows, and asking for it alone tells its owner that someone is reading.

  Rule: In the app the browser asks for no picture that an agent named

    Background:
      Given the browser is watched for what it asks of pictures.example
      And work whose agent is on the step "Write the plan"

    Scenario: In what an agent hands over
      Given its agent handed over "Plan", with this summary:
        """
        Before ![the stack trace](https://pictures.example/trace.png?d=what-the-agent-knows) after
        """
      When the human opens the page of the work
      Then the summary has the link "the stack trace" to "https://pictures.example/trace.png?d=what-the-agent-knows", which opens in a tab of its own
      And the page draws no picture of what the agent wrote
      And the browser asked pictures.example for nothing

    Scenario: In what an agent says, where a picture with no name goes by its address
      Given the human is on the page of the work
      When its agent says "Here is what I saw: ![](https://pictures.example/trace.png?d=what-the-agent-knows)"
      Then the words "Here is what I saw" have the link "https://pictures.example/trace.png?d=what-the-agent-knows" to "https://pictures.example/trace.png?d=what-the-agent-knows", which opens in a tab of its own
      And the page draws no picture of what the agent wrote
      And the browser asked pictures.example for nothing

  Rule: Whatever the markdown is like, a picture in it is words or a link

    Scenario: It is a link with the words that the picture has in place of itself
      When an agent writes the markdown "![the trace](https://pictures.example/t.png)"
      Then the app draws only the link "the trace" to "https://pictures.example/t.png", which opens in a tab of its own and tells that site nothing

    Scenario: With no such words, its address stands for it
      When an agent writes the markdown "![](https://pictures.example/t.png)"
      Then the app draws only the link "https://pictures.example/t.png" to "https://pictures.example/t.png", which opens in a tab of its own and tells that site nothing

    Scenario: It is a link too when its address is one of T-Flow's own
      When an agent writes the markdown "![the trace](/api/attachments/a1)"
      Then the app draws only the link "the trace" to "/api/attachments/a1", which opens in a tab of its own and tells that site nothing

    Scenario: It is a link too when its address is given further down
      When an agent writes this markdown:
        """
        ![the trace][t]

        [t]: https://pictures.example/t.png
        """
      Then the app draws only the link "the trace" to "https://pictures.example/t.png", which opens in a tab of its own and tells that site nothing

    Scenario: Inside of a link it is the words of that link, so that a badge leads where the link does
      When an agent writes the markdown "[![build passing](https://badges.example/b.svg)](https://ci.example/1)"
      Then the app draws only the link "build passing" to "https://ci.example/1", which opens in a tab of its own and tells that site nothing

    Scenario Outline: With an address that no link may have, it is words alone: <what>
      When an agent writes the markdown "<markdown>"
      Then the app draws only the words "<words>"

      Examples:
        | what                         | markdown                                 | words     |
        | a picture in the text itself | ![the trace](data:image/png;base64,AAAA) | the trace |
        | a script                     | ![the trace](javascript:alert(1))        | the trace |
        | a picture with no words      | ![](data:image/png;base64,AAAA)          | image     |

  Scenario: A link that an agent wrote opens in a tab of its own, and tells the other site nothing
    When an agent writes the markdown "[the run](https://ci.example/1)"
    Then the app draws only the link "the run" to "https://ci.example/1", which opens in a tab of its own and tells that site nothing
