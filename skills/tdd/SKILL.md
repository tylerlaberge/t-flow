---
name: tdd
description: Build a change test-first. Write the tests that define its behavior before any implementation, commit them alone as the first commit of the branch, and stop until the human approves them; then implement until they pass, without weakening them. Use when the user runs /tdd, asks for TDD, "tests first" or "write the tests before the code", or when a workflow stage (such as T-Flow's TDD stage) says to write the tests for a piece of work before building it.
argument-hint: "<ticket, issue number or description of the work>"
---

# tdd

**The tests are the specification.** The human reads them before any implementation exists, to
learn what the change will do, and approves the behavior by approving the tests. Afterwards the
same tests prove that the implementation does it.

The work has two halves with a gate between them:

- **Write the tests** (steps 1 to 6), then stop for approval.
- **Develop** (steps 7 and 8), only after the tests were approved.

In a staged workflow the stage says which half you are in. Do that half and no more.

## Rules

- **No implementation before approval.** Until the human approves the tests, the branch holds
  tests and what only tests need: fixtures, fakes, test helpers. No production code, and no stub
  of it.
- **The tests are the first commit of the branch,** alone. Anyone can read that one commit and
  know what will be built.
- **A test fails before it passes.** Run every new test and see it fail because the behavior is
  missing. A test that passes before the work is done proves nothing: fix it or drop it.
- **An approved test is a contract.** Never delete, skip, loosen or rewrite one to make it pass.
  When an approved test turns out to be wrong, stop and say so: changing it changes what was
  agreed, and the human approves that again.
- **Be thorough.** Every acceptance criterion, every state and every way to fail has a test. See
  _What thorough means_.
- **Follow the project.** Its `CLAUDE.md` and its existing tests say where tests live, how they
  are named, which harness and fixtures to use and which command runs them. Reuse them. Do not
  bring a new test tool into a project that has one.

## Steps

### Write the tests

1. **Understand the work.** Read the ticket and the approved plan, the project's `CLAUDE.md`, the
   code the change touches and the tests around it. List the acceptance criteria in your own
   words. When a criterion is unclear in a way that changes what a test would assert, ask before
   writing anything.
2. **List the tests before writing one.** For each criterion, write the behaviors that prove it as
   one-line sentences, and choose a kind of test for each (see _Choosing the kind of test_). Then
   add the cases the criteria did not say: see _What thorough means_. This list is the outline of
   the commit.
3. **Write the tests** so that a person can read them as a description of the feature. See
   _Tests a person can read_. Where the interface does not exist yet, the test decides it: the
   name of an operation, the shape of its answer, the label on a button. Take those from the plan,
   and say so at the handoff where you had to choose one yourself.
4. **Run them and read each failure.** Every new test must fail because the behavior is missing: a
   missing route, an element that is not on the page, a wrong value. A typo, a broken fixture or a
   helper that throws is a broken test, not a failing one: fix it. A test file that cannot load
   because the module it tests does not exist yet is failing for the right reason. Then run the
   tests that existed before: they still pass.
5. **Commit the tests alone,** on the work's branch, never on the default branch. The message says
   what behavior the tests describe, and that they fail until the implementation lands. When the
   work has a pull request, or the workflow says to open one, push the branch and keep the request
   a draft: its checks are red, and that is expected.
6. **Hand over and stop.** Give the human a reading guide:
   - what the change will do, as the tests state it, in a few plain sentences;
   - each acceptance criterion with the tests that prove it;
   - the test files, in the order to read them, and the command that runs them;
   - the result of the run: how many fail, and that each fails for the right reason;
   - every decision the tests made that the plan did not, and anything you chose not to test,
     with the reason.

   Then wait. In T-Flow, hand over through the stage's handoff. Anywhere else, ask the user and
   end the turn. Changes the human asks for go into the same commit (amend it, and push with
   `--force-with-lease` when it was pushed), so that the tests stay one commit at the start of
   the branch. Where the project forbids rewriting a pushed branch, add a commit that holds only
   tests.

### Develop

7. **Implement until the approved tests pass.** Work in small steps: pick a failing test, make it
   pass with the simplest code that is right, run the tests, and tidy the code while they are
   green. Commit the implementation after the tests commit, never into it.
   - Add tests as you go for what the implementation brings: the edge cases of a helper, a
     boundary you found. They go in the implementation's commits.
   - A mechanical fix to an approved test (an import path, a selector that was misspelled) is
     allowed. Keep a list of each one for the report.
   - Anything more is a change to the contract. Stop, show the test and what is wrong with it, and
     ask.
8. **Finish.** Run the approved tests and then the project's whole check. Report each acceptance
   criterion with the test that proves it, the result of the check, every approved test you
   touched and why, and anything left open. Where the change can be seen, show it working: a
   screenshot or a recording says more than a green line.

## Choosing the kind of test

Test a behavior at the outermost interface where a user or a caller meets it, and move down only
for what is too slow or too numerous to test there.

- **End to end, through the UI**: what a person does and sees. Every user-visible criterion has
  at least one. Drive the page as a person would, by role and visible name
  (`getByRole('button', { name: 'Add work' })`), so the test also fixes the words on the screen.
- **End to end, through the API**: what a caller sends and gets back, with the real service and a
  real database. Every operation has its success, each refusal (invalid input, not signed in, not
  allowed, not found, conflict) and what it leaves stored.
- **Integration**: one part against the real thing it depends on (a database, the file system,
  another process), for behavior the end-to-end tests reach only with effort: a migration, a lock,
  a retry.
- **Unit**: logic with many cases (a parser, a rule, a state machine), where each case is one fast
  test and the end-to-end tests cover one path through it.

Prefer end-to-end tests when in doubt: they are the ones that say what the feature does. A change
usually needs several kinds.

## What thorough means

Go through this list for every behavior, and write the cases that apply:

- **The path that works**, start to finish, as the ticket tells it.
- **Each acceptance criterion** by itself, so a failure names the criterion.
- **Amounts**: none, one, many, the limit, one past the limit.
- **Input**: missing, empty, too long, malformed, a duplicate, the wrong type.
- **Who**: not signed in, signed in as someone else, without the right to do it.
- **States**: every state a thing can be in, each allowed move between states, and each move that
  must be refused.
- **Failure**: the dependency is down, the request times out, the work is interrupted half-way.
  What the user sees, and what is left behind.
- **Time and order**: twice in a row, two at once, out of order, after a restart.
- **What must not happen**: nothing else changed, nothing leaked, no duplicate was made.
- **What was there before** still works: a test for the behavior next to the change, when none
  exists.

Say at the handoff which of these do not apply. An empty list is a claim too.

## Tests a person can read

- **The name is a sentence about behavior** in the words of the ticket: "an approved gate starts
  the next stage", not "test approve 2" or "calls the handler".
- **Group by feature and scenario,** in the order a person would learn the feature: the main path
  first, then the variations, then the refusals.
- **One behavior per test.** Arrange, act, assert, each visible at a glance.
- **Keep the mechanics out of the test.** Setup goes in fixtures; clicking and requesting go in
  helpers named for what the user does (`board.addWork(...)`, `gate.requestChanges(...)`). The
  test body then reads as the scenario. Use the project's own helper and fixture patterns.
- **Assert what a user or a caller can observe,** never how the code gets there. A test that
  knows the implementation breaks when the code is tidied, and tells the reader nothing.
- **No logic in a test**: no branches, no loops over cases with hidden data. Use the framework's
  table form (`test.each`) when the cases are a table.
- **Exact expectations.** The text, the status, the stored row: not "is truthy", not "has some
  items".
- **No sleeps.** Wait for the thing the test is about.

## When a test cannot come first

- **A bug**: the first commit is a test that reproduces it and fails.
- **A refactor**: the behavior does not change, so the existing tests are the contract. Check
  first that they cover the code being moved, and where they do not, the first commit adds tests
  that pin the current behavior and pass.
- **How something looks**: test the structure and the behavior (what is on the page, what a click
  does), and leave the look to the human, with a screenshot at the handoff.
- **Nothing to assert** (a rename, a dependency bump, a document): say so at the handoff instead
  of writing a test that asserts nothing. The human decides whether to skip the gate.
