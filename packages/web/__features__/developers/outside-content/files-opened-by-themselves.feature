Feature: A file that an agent attached can do nothing when the human opens it

  Its address is one of T-Flow's own, so a page that an agent wrote could do there what the app can.

  Scenario: A page shows its own styles and pictures, runs nothing and loads nothing
    Given work whose agent is on the step "Implement"
    And its agent wrote this into the file "report.html" of its worktree:
      """
      <!doctype html>
      <link rel="stylesheet" href="https://pictures.example/report.css">
      <style>h1 { color: rgb(1, 2, 3); background: url(https://pictures.example/trace.png) }</style>
      <h1>Report</h1>
      <img alt="of its own" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7">
      <img alt="from elsewhere" src="https://pictures.example/trace.png">
      <script>document.title = 'run'</script>
      """
    And its agent attached the file "report.html"
    When the human opens the file "report.html" by itself
    Then the heading "Report" is drawn in the color "rgb(1, 2, 3)"
    And the picture "of its own" is drawn
    And the picture "from elsewhere" is not drawn
    And the title of that page is not "run"
    And the browser asked pictures.example for nothing

  Scenario: A picture still shows
    Given work whose agent is on the step "Implement"
    And the human attached the file "degraded-badge-sketch.png"
    When the human opens the file "degraded-badge-sketch.png" by itself
    Then that page is the picture alone, and it is drawn

  Rule: In the app the same files are shown as ever

    Scenario: A picture is drawn
      Given work whose agent is on the step "Implement"
      And the human attached the file "degraded-badge-sketch.png"
      When the human opens the tab "Attachments" of the work
      Then the app draws the picture

    Scenario: A recording can be played
      Given work whose agent is on the step "Implement"
      And its agent made a recording of one frame, "replay.webm", in its worktree
      And its agent attached the file "replay.webm"
      When the human opens the tab "Attachments" of the work
      Then the recording in the app can be played
