/**
 * Whether the tables say of each test that was there before the features which scenario covers it, or why
 * none does. It fails on a table that is wrong, and on a test that is in none: `npm run parity`.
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

const problems: string[] = [];
for (const row of rows) {
  if (!known.has(keyOf(row.file, row.test)))
    problems.push(`${row.at}: ${row.file} has no test "${row.test}".`);
  if (row.feature !== '' && !scenarios.get(row.feature)?.has(row.scenario))
    problems.push(`${row.at}: there is no scenario "${row.scenario}" in ${row.feature}.`);
  if (row.feature === '' && !saysWhyNot(row))
    problems.push(`${row.at}: "${row.test}" has no scenario, and no reason why.`);
}

for (const { file, name } of tests)
  if (!listed.has(keyOf(file, name)))
    problems.push(`${file}: "${name}" is in no table. A new test is a feature.`);

for (const [words, files] of definitions)
  if (files.length > 1)
    problems.push(`"${words}" is defined ${files.length} times: ${files.join(', ')}.`);

const without = rows.filter(saysWhyNot);
console.log(`${tests.length} old tests. Without a scenario, for a reason: ${without.length}.`);
for (const { file, test, scenario } of without) console.log(`  ${file}: ${test}. ${scenario}`);

for (const problem of problems) console.error(problem);
if (problems.length > 0) process.exitCode = 1;
