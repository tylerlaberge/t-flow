import { glob, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseGherkin } from 'quickpickle';

type Feature = NonNullable<ReturnType<typeof parseGherkin>['feature']>;
type Child =
  | Feature['children'][number]
  | NonNullable<Feature['children'][number]['rule']>['children'][number];
type Scenario = NonNullable<Child['scenario']>;

/** The scenarios of every feature, by the feature: `server/developers/cycles/history`. */
export async function features(root: string): Promise<Map<string, Set<string>>> {
  const found = new Map<string, Set<string>>();
  for await (const file of glob('packages/*/__features__/**/*.feature', { cwd: root })) {
    const [, name = '', path = ''] =
      /^packages\/([^/]+)\/__features__\/(.+)\.feature$/.exec(file) ?? [];
    const { feature } = parseGherkin(await readFile(join(root, file), 'utf8'));
    const scenarios = (feature?.children ?? []).flatMap((child) =>
      'rule' in child && child.rule ? child.rule.children.flatMap(scenarioOf) : scenarioOf(child),
    );
    found.set(`${name}/${path}`, new Set(scenarios.flatMap(namesOf)));
  }
  return found;
}

function scenarioOf(child: Child): Scenario[] {
  return child.scenario ? [child.scenario] : [];
}

/**
 * An outline goes by its own name, which stands for all of its examples, and by that of each example. One
 * that has no example is never run, so it is no scenario.
 */
function namesOf({ name, examples }: Scenario): string[] {
  const each = examples.flatMap(({ tableHeader, tableBody }) =>
    tableBody.map((row) =>
      (tableHeader?.cells ?? []).reduce(
        (text, { value }, at) => text.replaceAll(`<${value}>`, row.cells[at]?.value ?? ''),
        name,
      ),
    ),
  );
  return examples.length > 0 && each.length === 0 ? [] : [name, ...each];
}
