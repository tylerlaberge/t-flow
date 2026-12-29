/**
 * Says which of the tests that were there before the features no scenario covers yet, and fails on a
 * table that is wrong: `npm run parity`, or with `-- --all` to have each of those tests by name.
 */
import { fileURLToPath } from 'node:url';
import { features } from './reading/features.ts';
import { oldTests } from './reading/old-tests.ts';
import { steps } from './reading/steps.ts';
import { saysWhyNot, tables } from './reading/tables.ts';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const [tests, scenarios, rows, definitions] = await Promise.all([
  oldTests(root),
  features(root),
  tables(fileURLToPath(new URL('.', import.meta.url))),
  steps(root),
]);

const keyOf = (file: string, test: string) => `${file} > ${test}`;
const known = new Set(tests.map(({ file, name }) => keyOf(file, name)));
const listed = new Set(rows.map(({ file, test }) => keyOf(file, test)));
const begun = new Set(rows.map(({ file }) => file));

const problems: string[] = [];
for (const row of rows) {
  if (!known.has(keyOf(row.file, row.test)))
    problems.push(`${row.at}: ${row.file} has no test "${row.test}".`);
  if (row.feature !== '' && !scenarios.get(row.feature)?.has(row.scenario))
    problems.push(`${row.at}: there is no scenario "${row.scenario}" in ${row.feature}.`);
  if (row.feature === '' && !saysWhyNot(row))
    problems.push(`${row.at}: "${row.test}" has no scenario, and no reason why.`);
}

const missing = tests.filter(({ file, name }) => !listed.has(keyOf(file, name)));
for (const { file, name } of missing)
  if (begun.has(file))
    problems.push(`${file}: "${name}" is in no table, as others of its file are.`);

for (const [words, files] of definitions)
  if (files.length > 1)
    problems.push(`"${words}" is defined ${files.length} times: ${files.join(', ')}.`);

const uncovered = rows.filter(saysWhyNot);
console.log(`${tests.length} old tests: ${listed.size} in the tables, ${missing.length} to come.`);
console.log(`Without a scenario, for a reason: ${uncovered.length}.`);
for (const row of uncovered) console.log(`  ${row.file}: ${row.test}. ${row.scenario}`);
if (process.argv.includes('--all'))
  for (const { file, name } of missing) console.log(`  to come: ${keyOf(file, name)}`);

for (const problem of problems) console.error(problem);
if (problems.length > 0) process.exitCode = 1;
