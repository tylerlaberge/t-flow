import { observer } from 'mobx-react-lite';
import { Icon } from '../../../components/icon/icon';
import { StepNode } from '../../../components/node/step-node';
import { TurnTag } from '../../../components/turn/turn-tag';
import { WhatWentWrong } from '../../../components/went-wrong/what-went-wrong';
import { useWork } from '../work-context';

/** A step that is the human's alone: the flow's guidance, and one thing to do. */
export const OwnStep = observer(function OwnStep() {
  const { gate, work, reading } = useWork();
  if (!work || !reading) return null;
  return (
    <div className="tf-handoff">
      <header className="tf-handoff__head">
        <p className="tf-caps tf-handoff__kicker">
          <StepNode doer="human" stateClass="is-waiting" size="xs" />
          {gate.kicker}
        </p>
        <h2 className="tf-handoff__title">{work.step}</h2>
        <p className="tf-handoff__meta">
          <TurnTag label="You" tone="you" />{' '}
          <span>This step is yours. The agent does nothing here.</span>
        </p>
      </header>
      <div className="tf-handoff__body">
        <p className="tf-handoff__guide" role="note" aria-label="From the flow">
          {gate.guidance}
        </p>
      </div>
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would bring a form's frame; this is the footer of the handoff. */}
      <footer className="tf-decide" role="group" aria-label="Your decision">
        <WhatWentWrong of={gate.wentWrong} />
        <div className="tf-decide__row">
          <p className="tf-decide__then">
            <b>Mark as done</b> {gate.approveLeads}
          </p>
          <div className="tf-decide__acts tf-decide__acts--links">
            {reading.links.changes.length > 0 && (
              <ul className="tf-decide__links" aria-label="Pull and merge requests">
                {reading.links.changes.map((change) => (
                  <li key={change.href}>
                    <a className="tf-btn" href={change.href} target="_blank" rel="noreferrer">
                      <Icon name={change.icon} />
                      Open {change.name}
                      <Icon name="external" size="sm" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
            <button
              className="tf-btn tf-btn--you"
              type="button"
              title={gate.hints.approve}
              disabled={!gate.canAct}
              onClick={gate.approve}
            >
              <Icon name="check" />
              Mark as done
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
});
