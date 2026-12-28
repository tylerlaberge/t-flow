import { observer } from 'mobx-react-lite';
import { useId } from 'react';
import { useStores } from '../../app/app-context';
import { Icon } from '../../components/icon/icon';
import { StepNode } from '../../components/node/step-node';
import { TimelineView } from '../../components/timeline/timeline-view';
import type { FlowCard } from '../../stores/flows/flows-view-store';
import { StepsTable } from './steps-table';

/** One flow: its name and shape in a line, its timeline with a legend, and its steps in a table. */
export const FlowCardView = observer(function FlowCardView({ card }: { card: FlowCard }) {
  const { flowsView } = useStores();
  const nameId = useId();
  return (
    <section className="tf-flow" aria-labelledby={nameId}>
      <header className="tf-flow__head">
        <h2 className="tf-flow__name" id={nameId}>
          {card.name}
        </h2>
        {card.isDefault && <span className="tf-tag tf-tag--chrome">Default</span>}
        <span className="tf-flow__sum">{card.summary}</span>
        <p className="tf-flow__desc">{card.description}</p>
        <p className="tf-flow__takes">
          <Icon name={card.takes.icon} size="sm" />
          {card.takes.words}
          {card.runsWith && <span>· {card.runsWith}</span>}
        </p>
      </header>
      <div className="tf-flow__map">
        <TimelineView timeline={card.timeline} size="large" headingLevel={3} />
        <p className="tf-flow__legend">
          {card.explainsShapes && (
            <>
              <span className="tf-legend">
                <StepNode doer="agent" stateClass="" />a step the Agent does
              </span>
              <span className="tf-legend">
                <StepNode doer="human" stateClass="" />a step you do: a gate
              </span>
            </>
          )}
          {card.returns && (
            <span className="tf-back">
              <Icon name="return" size="sm" />
              {card.returns.lead}
              <b>{card.returns.stages}</b>
            </span>
          )}
        </p>
      </div>
      <StepsTable steps={card.steps} />
      <footer className="tf-flow__foot">
        <Icon name="file" size="sm" />
        <span className="tf-mono">{flowsView.file}</span>
        <span>
          under <span className="tf-mono">{card.key}</span>
        </span>
      </footer>
    </section>
  );
});
