Feature: A page that hears nothing from T-Flow says why

  T-Flow answers only a browser that has its key. A browser that has none is told so, and not that the link is
  lost, since then T-Flow is there. The app tries again by itself every second or two.

  Rule: A page that opens without the key says that it has none

    Scenario: Before T-Flow has said why it does not answer, the page does not call the link lost
      Given a browser that has no key
      When the app opens there
      Then it says that it is linking up
      And it says neither that the link is lost nor that it has no key

    Scenario: Once T-Flow has said so, the page says that it has no key, and lets nothing be done
      Given a browser that has no key
      And the app is open there
      When T-Flow has answered that it takes a key
      Then it says that it has no key
      And it does not say that the link is lost
      And nothing can be done there

    Scenario: It goes on saying so for as long as the browser has none
      Given a browser that has no key
      And the app is open there
      And T-Flow has answered that it takes a key
      When the app tries again
      Then it says that it has no key
      And after the answer it still says so
      And it has tried 2 times in all, and will try again

    Scenario: It links up by itself once the browser has the key
      Given a browser that has no key
      And the app is open there
      And T-Flow has answered that it takes a key
      And the browser was given the key
      When the app tries again
      Then it says that it is linked
      And it will not try again

  Rule: A page that opens where no T-Flow is says that the link is lost

    Scenario: Nothing is said of a key
      Given no T-Flow is running
      And the app is open there
      When the app has found nobody to ask
      Then it says that the link is lost
      And it does not say that it has no key

  Rule: A page that was linked knows at once

    Scenario: The link is lost as soon as nothing comes from T-Flow any more
      Given the app is open, and linked
      When the connection to T-Flow breaks
      Then it says that the link is lost

    Scenario: It has no key as soon as T-Flow refuses anything for want of it
      Given the app is open, and linked
      When T-Flow refuses a request of the app, since it shows no key
      Then it says that it has no key
      And it will try again
