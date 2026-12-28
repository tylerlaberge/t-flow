#!/usr/bin/env node
// A stand-in for the GitHub CLI. A test project puts it first on the server's PATH as `gh`, so
// T-Flow runs its real code for reading issues against the issues of `fixtures/issues.json`.
//
// It answers the read-only commands T-Flow may use, whatever flags they carry:
//   gh auth status
//   gh repo view --json nameWithOwner
//   gh issue view <number or link> --json <fields>
//   gh pr view <number, link or branch> --json <fields>
//
// FAKE_GH_STATE names a JSON file: { "signedIn": boolean, "issues": [...], "pullRequests": [...] }.

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const state = JSON.parse(readFileSync(process.env.FAKE_GH_STATE, 'utf8'));
const [group, command, ...rest] = process.argv.slice(2);

function fail(message, exitCode = 1) {
  process.stderr.write(`${message}\n`);
  process.exit(exitCode);
}

function print(value) {
  process.stdout.write(`${JSON.stringify(value)}\n`);
  process.exit(0);
}

/** The first argument that is not a flag, nor the value of `--json`, `--repo` or `--jq`. */
function subject(args) {
  const flagsWithValue = new Set(['--json', '--repo', '-R', '--jq', '-q']);
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (flagsWithValue.has(arg)) index += 1;
    else if (!arg.startsWith('-')) return arg;
  }
  return undefined;
}

/** The repository of the folder gh is run in, from its remote, as the real gh works it out. */
function repositoryOfTheRemote() {
  try {
    const remote = execFileSync('git', ['remote', 'get-url', 'origin'], { encoding: 'utf8' });
    return /github\.com[:/](.+?)(\.git)?\s*$/.exec(remote)?.[1];
  } catch {
    return fail('no git remotes found');
  }
}

/** An issue asked for by its number is one of the folder's own repository, whichever that is. */
function numberIsAll(reference) {
  return /^#?\d+$/.test(String(reference));
}

/** The address with the repository of the folder in it. A folder without a remote changes nothing. */
function ofThisRepository(url) {
  try {
    const remote = execFileSync('git', ['remote', 'get-url', 'origin'], { encoding: 'utf8' });
    const [, name] = /github\.com[:/](.+?)(\.git)?\s*$/.exec(remote) ?? [];
    return name ? url.replace('quietloop/switchyard', name) : url;
  } catch {
    return url;
  }
}

/** `412`, `#412` and `https://github.com/owner/repo/issues/412` all name issue 412. */
function numberOf(reference) {
  const match = /(\d+)\/?$/.exec(String(reference ?? ''));
  return match ? Number(match[1]) : undefined;
}

if (group === 'auth' && command === 'status') {
  if (!state.signedIn)
    fail('You are not logged into any GitHub hosts. To log in, run: gh auth login');
  process.stdout.write('github.com\n  ✓ Logged in to github.com account quietloop-dev\n');
  process.exit(0);
}

if (!state.signedIn) fail('To get started with GitHub CLI, please run:  gh auth login', 4);

if (group === 'repo' && command === 'view') {
  print({ nameWithOwner: repositoryOfTheRemote() });
}

if (group === 'issue' && command === 'view') {
  const number = numberOf(subject(rest));
  const issue = state.issues.find((candidate) => candidate.number === number);
  if (!issue)
    fail(`GraphQL: Could not resolve to an Issue with the number of ${number}. (repository.issue)`);
  const url = numberIsAll(subject(rest)) ? ofThisRepository(issue.url) : issue.url;
  print({
    ...issue,
    url,
    labels: issue.labels.map((name) => ({ name })),
    comments: Array.from({ length: issue.comments }, (_, index) => ({ id: `comment-${index}` })),
  });
}

if (group === 'pr' && command === 'view') {
  const reference = subject(rest);
  const pullRequest = (state.pullRequests ?? []).find(
    (candidate) => candidate.number === numberOf(reference) || candidate.headRefName === reference,
  );
  if (!pullRequest) fail(`no pull requests found for "${reference}"`);
  print(pullRequest);
}

fail(`fake gh: unknown command "${[group, command].filter(Boolean).join(' ')}"`, 2);
