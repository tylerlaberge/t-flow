Feature: Every answer tells the browser what may be done with it

  No other site may put T-Flow in a frame, where a page laid over it could collect a click on Approve. And a
  page may load only what T-Flow itself serves. A file that an agent attached is trusted less still: opened by
  itself, it may load nothing at all.

  Rule: No other site may frame an answer, and the browser neither guesses what it is nor tells where it was

    Scenario Outline: That holds for <answer>
      When <who> asks for the address "<address>"
      Then T-Flow answers with the status <status>
      And the browser is told this with the answer:
        | x-frame-options        | DENY        |
        | x-content-type-options | nosniff     |
        | referrer-policy        | same-origin |
        | x-dns-prefetch-control | off         |
      And the policy of the answer has these rules, among others:
        | default-src     | 'self' |
        | frame-ancestors | 'none' |

      Examples:
        | answer                              | who                                                             | address                | status |
        | the page                            | a caller with the key                                           | /                      | 200    |
        | the page at the address of a view   | a caller with the key                                           | /work/w1               | 200    |
        | what T-Flow says                    | a caller with the key                                           | /api/project           | 200    |
        | what T-Flow does not have           | a caller with the key                                           | /api/work/no-such-work | 404    |
        | an address that is none of T-Flow's | a caller with the key                                           | /api/no-such-thing     | 404    |
        | an address that cannot be read      | a caller with the key                                           | /%zz                   | 400    |
        | the stream of what changes          | a caller with the key                                           | /api/events            | 200    |
        | the refusal of a caller with no key | a caller without the key                                        | /api/project           | 401    |
        | the refusal of another site's page  | a page of "https://elsewhere.example" in a browser with the key | /api/project           | 403    |

    Scenario: That holds for the script of the app
      When a caller with the key asks for the script that the page of the app names
      Then T-Flow answers with the status 200
      And the browser is told this with the answer:
        | x-frame-options        | DENY        |
        | x-content-type-options | nosniff     |
        | referrer-policy        | same-origin |
        | x-dns-prefetch-control | off         |
      And the policy of the answer has these rules, among others:
        | default-src     | 'self' |
        | frame-ancestors | 'none' |

  Rule: A page of the app may load what T-Flow serves and icons that are kept as data, and nothing else

    Scenario: The policy of the page says just that
      When a caller with the key asks for the address "/"
      Then the policy of the answer has these rules, and no other:
        | default-src     | 'self'       |
        | img-src         | 'self' data: |
        | object-src      | 'none'       |
        | base-uri        | 'none'       |
        | form-action     | 'none'       |
        | frame-ancestors | 'none'       |

  Rule: A file that is attached runs no script, and loads nothing from anywhere

    Scenario: The policy of an attached page is its own
      Given work whose agent is on the step "Implement"
      And its agent wrote "<h1>Report</h1>" into the file "report.html" of its worktree
      And its agent attached the file "report.html"
      When a caller with the key asks for the file "report.html"
      Then T-Flow answers with the status 200
      And the answer is said to be "text/html"
      And the policy of the answer has these rules, and no other:
        | sandbox         |                 |
        | default-src     | 'none'          |
        | style-src       | 'unsafe-inline' |
        | img-src         | data:           |
        | frame-ancestors | 'none'          |

    Scenario Outline: No other site may frame <what>
      Given work whose agent is on the step "Implement"
      And the human attached the file "dlq-replay-selected.webm"
      When a caller with the key asks for <part> the file "dlq-replay-selected.webm"
      Then T-Flow answers with the status <status>
      And the browser is told this with the answer:
        | x-frame-options        | DENY        |
        | x-content-type-options | nosniff     |
        | referrer-policy        | same-origin |
        | x-dns-prefetch-control | off         |
      And the policy of the answer has these rules, among others:
        | sandbox         |        |
        | frame-ancestors | 'none' |

      Examples:
        | what                             | part               | status |
        | the whole of it                  | all of             | 200    |
        | a part of it                     | "bytes=0-9" of     | 206    |
        | the refusal of a part it has not | "bytes=999999-" of | 416    |

  Scenario: An address that cannot be read is refused as any bad input is
    When a caller with the key asks for the address "/%zz"
    Then T-Flow answers with the status 400 and the code "invalid_input", as JSON
