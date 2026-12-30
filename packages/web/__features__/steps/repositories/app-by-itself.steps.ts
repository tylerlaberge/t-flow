import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { AppByItself, repositoryIn, standingCalled } from './app-by-itself';

// The app by itself: in no browser, and with no T-Flow behind it but what the scenario says. A repository
// goes by its folder, and the branch that is checked out there is called for it: "main-of-ledger".

const its = (world: TFlowWorld) => world.its(AppByItself);

// What there is

/** In that order. An agent has the work, where the repository has some. */
Given(
  'an app by itself, with these repositories on the board:',
  (world: TFlowWorld, table: DataTable) => {
    for (const { folder = '', standing = '', work = '' } of table.hashes()) {
      its(world).hasRepository(repositoryIn(folder, standingCalled(standing)));
      if (work !== '') its(world).hasWork(work, folder);
    }
  },
);

/** For all repositories, where it names none. */
Given('these flows in that app:', (world: TFlowWorld, table: DataTable) => {
  const flows = table
    .hashes()
    .map(({ flow: name = '', repositories = '', default: isDefault }) => ({
      name,
      repositories: repositories === '' ? null : repositories.split(', '),
      isDefault: isDefault === 'yes',
    }));
  its(world).hasFlows(flows);
});

Given('that app is opened at {string}', (world: TFlowWorld, address: string) =>
  its(world).open(address),
);

// What T-Flow tells it

When(
  'T-Flow tells that app that {string} is {string} now',
  (world: TFlowWorld, folder: string, standing: string) =>
    its(world).standsNow(folder, standingCalled(standing)),
);

When(
  'T-Flow tells that app of the board as a whole, where {int} things need the human and no repository is named',
  async (world: TFlowWorld, needsYou: number) => {
    const data = { ...its(world).projectOfAll, baseBranch: null, needsYou };
    its(world).services.events.say({ id: '1', type: 'project', data });
    await its(world).settles();
  },
);

When('that app is loaded again', (world: TFlowWorld) => its(world).load());

// Where it is

Then(
  'that app is in {string}, where the branch {string} is checked out',
  (world: TFlowWorld, folder: string, branch: string) => {
    const { here, project, shell } = its(world).stores;
    expect(here.repository?.id).toBe(folder);
    expect(shell.repository).toBe(its(world).find(folder).name);
    expect(project.project).toMatchObject({
      repository: its(world).find(folder).name,
      baseBranch: branch,
    });
  },
);

Then('that app is in no repository, and its top bar names none', (world: TFlowWorld) => {
  const { here, shell } = its(world).stores;
  expect([here.repository, shell.repository]).toEqual([null, null]);
});

Then('the address of that app is {string}', (world: TFlowWorld, address: string) => {
  expect(its(world).services.address.read()).toBe(address);
});

Then('that app has the tab {string} open', (world: TFlowWorld, tab: string) => {
  expect(its(world).stores.router.workTab).toBe(tab.toLowerCase());
});

Then('that app has {int} things that need the human', (world: TFlowWorld, count: number) => {
  expect(its(world).stores.project.project?.needsYou).toBe(count);
});

// Its board, and the page of a piece of work

/** Every row of every section, in their order. A button or a link at the end of a row is what can be done. */
Then(
  'the board of that app has these rows, and no other:',
  (world: TFlowWorld, table: DataTable) => {
    const rows = its(world).stores.board.sections.flatMap(({ name, rows }) =>
      rows.map((row) => ({
        section: name,
        work: row.title,
        'whose turn': row.turn.label,
        'what it says': row.live?.text ?? '',
        'what can be done': row.action.kind === 'none' ? 'nothing' : row.action.kind,
      })),
    );
    expect(rows).toEqual(table.hashes());
  },
);

const yesOrNo = (is: boolean | undefined) => (is ? 'yes' : 'no');

Then(
  'on the page of each piece of work, that app lets the human do this:',
  (world: TFlowWorld, table: DataTable) => {
    const { router, works } = its(world).stores;
    for (const { work: title, ...can } of table.hashes()) {
      const work = works.all.find((one) => one.title === title);
      if (!work) throw new Error(`That app has no work "${title}".`);
      router.go(`/work/${work.id}`);
      // Another page may be open only once the address has changed: it is read anew each time.
      const { openWork } = its(world).stores;
      expect(openWork?.id).toBe(work.id);
      expect({
        'act on it': yesOrNo(openWork?.canAct),
        'discard it': yesOrNo(openWork?.canDiscard),
      }).toEqual(can);
    }
  },
);

// The Add work form

Given('the Add work form of that app is open', (world: TFlowWorld) => {
  const { addWork } = its(world).stores;
  addWork.open();
  expect(addWork.isOpen).toBe(true);
});

Given('in that form the human wrote {string}', (world: TFlowWorld, description: string) => {
  its(world).stores.addWork.writeDescription(description);
});

Given(
  'in that form the human picked/picks the flow {string}',
  (world: TFlowWorld, name: string) => {
    const { flowChoice } = its(world).stores.addWork;
    const flow = flowChoice.options.find((one) => one.name === name);
    if (!flow) throw new Error(`The form does not offer the flow "${name}".`);
    flowChoice.pick(flow.id);
    expect(flowChoice.flow?.name).toBe(name);
  },
);

Given(
  'in that form the human picked/picks the repository in {string}',
  async (world: TFlowWorld, folder: string) => {
    its(world).stores.addWork.pickRepository(folder);
    await its(world).settles();
  },
);

/** Every flow that is offered, in its order. */
Then('that form offers these flows:', (world: TFlowWorld, table: DataTable) => {
  const { options } = its(world).stores.addWork.flowChoice;
  const offered = options.map(({ name, isDefault, isPicked }) => ({
    flow: name,
    'followed by itself': yesOrNo(isDefault),
    picked: yesOrNo(isPicked),
  }));
  expect(offered).toEqual(table.hashes());
});

Then(
  'that form says that no flow is for {string}, and not when the work starts',
  (world: TFlowWorld, name: string) => {
    const { lacksFlow, whenItStarts } = its(world).stores.addWork;
    expect([lacksFlow, whenItStarts]).toEqual([name, '']);
  },
);

Then('that form does not say that a flow is missing', (world: TFlowWorld) => {
  expect(its(world).stores.addWork.lacksFlow).toBeNull();
});

Then('the work in that form goes to {string}', (world: TFlowWorld, folder: string) => {
  expect(its(world).stores.addWork.repositoryChoice.repository?.id).toBe(folder);
});

Then('the work in that form goes nowhere', (world: TFlowWorld) => {
  expect(its(world).stores.addWork.repositoryChoice.repository).toBeNull();
});

Then('it can be started from that form', (world: TFlowWorld) => {
  expect(its(world).stores.addWork.canStart).toBe(true);
});

Then('it cannot be started from that form', (world: TFlowWorld) => {
  expect(its(world).stores.addWork.canStart).toBe(false);
});

Then(
  'the Add work form of that app cannot be opened: {string}',
  (world: TFlowWorld, why: string) => {
    const { addWork } = its(world).stores;
    expect([addWork.canOpen, addWork.comesFirst]).toEqual([false, why]);
    addWork.open();
    expect(addWork.isOpen).toBe(false);
  },
);

// The Flows view

/** Of every flow there is, in its order. An empty cell: nothing of the kind is said. */
Then('the Flows view of that app says this:', (world: TFlowWorld, table: DataTable) => {
  const said = its(world).stores.flowsView.cards.map(({ drawing, unknown }) => ({
    flow: drawing.name,
    'whom it is for': drawing.onlyFor ?? '',
    'what T-Flow does not know': unknown ?? '',
  }));
  expect(said).toEqual(table.hashes());
});
