Feature: No other page can show the app inside its own

  A page that did could lay something over the app, and have the human click there what they do not see.

  Scenario: The browser refuses to show it there
    When another page shows the app inside its own
    Then the browser shows an error there, and not the app
