Feature: The address that T-Flow gives the human opens the app in their browser

  T-Flow prints an address with its key in it. The browser gets the key in a cookie for it, and is sent on to
  an address without the key, so that the key stays out of the history and of whatever is copied.

  In an address, {key} stands for the key of T-Flow, and {pass} for the pass of the address that T-Flow had
  the browser open.

  Rule: The address with the key gives the browser a cookie

    Scenario: The browser is sent on to the same page, and to no address with the key in it
      When a browser without the key opens "/work/w1?tab=history&key={key}"
      Then it is sent on to "/work/w1?tab=history" of T-Flow, and keeps nothing of that answer
      And it is given the key in the cookie of T-Flow's port, which says of itself:
        | HttpOnly         |
        | Max-Age=31536000 |
        | Path=/           |
        | SameSite=Strict  |

    Scenario: The cookie is enough from then on
      Given a browser without the key opened "/?key={key}"
      When it asks for the repository with the cookie that it was given
      Then T-Flow tells it of quietloop/switchyard

    Scenario: A key that is not the one gives nothing, and is taken out of the address all the same
      When a browser without the key opens "/?key=not-the-key"
      Then it is sent on to "/" of T-Flow, and keeps nothing of that answer
      And it is given no cookie

    Scenario: No address leads the browser to another site
      When a browser without the key opens "//attacker.example/?key={key}"
      Then it is sent on to "//attacker.example/" of T-Flow, and keeps nothing of that answer

  Rule: The address that T-Flow has the browser open holds a pass in place of the key

    That address is an argument of a program that runs, which every user of the machine can read. So it holds a
    pass, which is good once and soon.

    Background:
      Given T-Flow was started with "t-flow start", and had the browser open an address

    Scenario: It holds a pass, and only the terminal shows the key
      Then that address is "{address}/?pass={pass}&in=switchyard", with a pass of 32 bytes
      And that address does not hold the key
      And T-Flow printed the line "Open it at {address}/?key={key}&in=switchyard"
      And T-Flow did not print the pass

    Scenario: It gives the browser the key
      When a browser without the key opens that address
      Then it is sent on to "/?in=switchyard" of T-Flow, and keeps nothing of that answer
      And it is given the key in the cookie of T-Flow's port

    Scenario: It does that once
      Given a browser without the key opened that address
      When another browser without the key opens that address
      Then it is sent on to "/?in=switchyard" of T-Flow, and keeps nothing of that answer
      And it is given no cookie

    Scenario: It is worth nothing once T-Flow was started again
      Given T-Flow restarted
      When a browser without the key opens that address
      Then it is given no cookie

  Rule: A pass is good once, and for two minutes

    Scenario: It is taken once
      Given a pass
      When it is shown after 1 second
      Then the pass is taken
      And the pass is not taken a second time

    Scenario Outline: It is <taken or not> <seconds> seconds later
      Given a pass
      When it is shown after <seconds> seconds
      Then the pass is <taken or not>

      Examples:
        | seconds | taken or not |
        | 119     | taken        |
        | 120     | not taken    |

    Scenario: Each is another, and nothing that is nearly a pass is taken for one
      Given a pass, and one that was made after it
      Then the two are not the same
      And none of these is taken for the first:
        | nothing at all                       |
        | the pass and one more letter         |
        | the pass without its first letter    |
        | as many letters as a pass has, all A |
      And the first is still good

  Rule: Started with "--no-open" it opens no browser, and there is no pass

    Scenario Outline: Then <what> is taken for no pass
      Given T-Flow was started with "t-flow start --no-open"
      When a browser without the key opens "/?pass=<pass>"
      Then it is given no cookie
      And T-Flow has had the browser open nothing

      Examples:
        | what                | pass                                        |
        | one that is made up | AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA |
        | the key             | {key}                                       |
