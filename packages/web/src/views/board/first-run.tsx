import { observer } from 'mobx-react-lite';
import { useStores } from '../../app/app-context';
import { Icon } from '../../components/icon/icon';
import { AppLink } from '../../components/link/app-link';
import { StepNode } from '../../components/node/step-node';
import { TimelineView } from '../../components/timeline/timeline-view';
import { NoFlows } from '../flows/no-flows';
import { Lettering } from '../shell/wordmark';
import { NoRepository } from './no-repository';

/** The board before there is any work: how to begin, and the checks at start-up. */
export const FirstRun = observer(function FirstRun() {
  const { firstRun, flows, repositories, shell } = useStores();
  // Which of them it says is not known before the repositories and the flows are.
  if (flows.flows === null || repositories.known === null) return null;
  return (
    <div className="tf-empty">
      <span className="tf-brand tf-brand--hero" aria-hidden="true">
        <Lettering />
        <span className="tf-plate tf-brand__model">{shell.version}</span>
      </span>
      <HowToBegin />
      <ul className="tf-checks" aria-label="Checks at start-up">
        {firstRun.checks.map((check) => (
          <li key={check.id} className={check.ok ? undefined : 'is-failing'}>
            <span>
              <Icon name={check.ok ? 'check' : 'warning'} size="sm" />
              {check.text}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
});

/** What comes next: a repository to work in, a flow to follow, and then the work. */
const HowToBegin = observer(function HowToBegin() {
  const { firstRun, flows, repositories } = useStores();
  if (repositories.areNone) return <NoRepository />;
  if (flows.isEmpty) return <NoFlows headingLevel={1} />;
  if (firstRun.lacksFlow) return <NoFlows headingLevel={1} repository={firstRun.lacksFlow} />;
  return <ReadyForWork />;
});

/** How work is begun, with the flow it would follow. */
const ReadyForWork = observer(function ReadyForWork() {
  const { firstRun, addWork } = useStores();
  const flow = firstRun.flow;
  return (
    <>
      <div className="tf-empty__lede">
        <h1 className="tf-empty__title">The line is clear.</h1>
        <p className="tf-empty__text">
          Hand an agent a piece of work. It runs your flow one stage at a time, and stops at every
          gate until you say go.
        </p>
      </div>
      <div className="tf-empty__actions">
        <button
          className="tf-btn tf-btn--chrome tf-btn--lg"
          type="button"
          disabled={!addWork.canOpen}
          onClick={addWork.open}
        >
          <Icon name="plus" size="lg" />
          Add work
        </button>
        <AppLink className="tf-btn tf-btn--lg" href="/flows">
          See your flows
        </AppLink>
      </div>
      {flow && (
        // biome-ignore lint/a11y/useSemanticElements: a fieldset would bring a form's frame; this is a group of things to read.
        <div className="tf-empty__flow" role="group" aria-label="Your default flow">
          <div className="tf-empty__flow-head">
            <span className="tf-caps">Your default flow</span>
            <b>{flow.name}</b>
            <span className="tf-mono">{flow.summary}</span>
          </div>
          <TimelineView timeline={flow.timeline} size="large" headingLevel={3} />
          <div className="tf-empty__flow-foot">
            <span className="tf-legend">
              <StepNode doer="agent" stateClass="" />
              the Agent's step
            </span>
            <span className="tf-legend">
              <StepNode doer="human" stateClass="" />
              your gate
            </span>
            <span className="tf-topbar__spacer" />
            <span>
              Flows live in <code>{flow.file}</code>
            </span>
          </div>
        </div>
      )}
    </>
  );
});
