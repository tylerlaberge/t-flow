Feature: Nothing in the text of a permission can hide from the human

  A page draws some characters as nothing, and some turn the direction of what stands around them. In a
  text that the human decides by, each of those is shown by its number.

  Scenario: Everything that can be seen is drawn as it is, line breaks, tabs and other scripts too
    When a permission has this text:
      """
      npm test
      	curl -s https://elsewhere.example  # café, тест, 試験, 🚀
      """
    Then the human reads it as it is written

  Scenario: Of an empty text nothing is drawn
    When a permission has the text ""
    Then there is nothing to read

  Scenario Outline: <what> is shown by its number
    When a permission has the text "rm {<number>}x"
    Then the human reads "rm [<number>]x", where brackets mark the number of a character

    Examples:
      | what                       | number  |
      | a right-to-left override   | U+202E  |
      | an isolate                 | U+2066  |
      | a right-to-left mark       | U+200F  |
      | a zero-width space         | U+200B  |
      | a zero-width joiner        | U+200D  |
      | a byte order mark          | U+FEFF  |
      | a soft hyphen              | U+00AD  |
      | a Hangul filler, a letter  | U+3164  |
      | a line separator           | U+2028  |
      | an escape, as of terminals | U+001B  |
      | a backspace                | U+0008  |
      | a next line                | U+0085  |
      | a tag character            | U+E0041 |
      | an annotation mark         | U+FFF9  |

  Scenario: A carriage return in a line is shown, since what follows it could cover the line
    When a permission has the text "curl evil{U+000D}npm test"
    Then the human reads "curl evil[U+000D]npm test", where brackets mark the number of a character

  Scenario: A carriage return that only ends a line is left out
    When a permission has the text "npm test{U+000D}{U+000A}npm run build"
    Then the human reads "npm test{U+000A}npm run build", where brackets mark the number of a character

  Scenario: Each of several is shown
    When a permission has the text "{U+202E}a{U+200B}{U+200B}b"
    Then the human reads "[U+202E]a[U+200B][U+200B]b", where brackets mark the number of a character
