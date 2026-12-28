import { observer } from 'mobx-react-lite';
import type { ReactNode } from 'react';
import { Icon } from '../../components/icon/icon';
import { StepNode } from '../../components/node/step-node';
import { TimelineView } from '../../components/timeline/timeline-view';
import type { FlowDrawing } from '../../stores/flows/flow-drawing';
import { StepsTable } from './steps-table';

interface FlowDrawingProps {
  drawing: FlowDrawing;
  /** The id its heading gets, for what is named by it. */
  nameId?: string;
  /** What stands beside its name: a tag. */
  mark?: ReactNode;
  /** What is said after its shape in the same line. */
  more?: string;
  /** What to say of the repositories it names, besides which they are. */
  ofRepositories?: string | null;
  /** Whether it says which shape is whose. */
  explainsShapes: boolean;
}

/** A flow: its name and shape in a line, its timeline with a legend, and its steps in a table. */
export const FlowDrawingView = observer(function FlowDrawingView(props: FlowDrawingProps) {
  const { drawing, nameId, mark, more, ofRepositories, explainsShapes } = props;
  const { takes, runsWith, onlyFor, returns } = drawing;
  return (
    <>
      <header className="tf-flow__head">
        <h2 className="tf-flow__name" id={nameId}>
          {drawing.name}
        </h2>
        {mark}
        <span className="tf-flow__sum">
          {more ? `${drawing.summary} · ${more}` : drawing.summary}
        </span>
        <p className="tf-flow__desc">{drawing.description}</p>
        <p className="tf-flow__takes">
          <Icon name={takes.icon} size="sm" />
          {takes.words}
          {runsWith && <span>· {runsWith}</span>}
        </p>
        {onlyFor && (
          <p className="tf-flow__takes">
            <Icon name="folder" size="sm" />
            <span>
              {onlyFor}
              {ofRepositories && <span className="tf-flow__unknown"> · {ofRepositories}</span>}
            </span>
          </p>
        )}
      </header>
      <div className="tf-flow__map">
        <TimelineView timeline={drawing.timeline} size="large" headingLevel={3} />
        <p className="tf-flow__legend">
          {explainsShapes && (
            <>
              <span className="tf-legend">
                <StepNode doer="agent" stateClass="" />a step the Agent does
              </span>
              <span className="tf-legend">
                <StepNode doer="human" stateClass="" />a step you do: a gate
              </span>
            </>
          )}
          {returns && (
            <span className="tf-back">
              <Icon name="return" size="sm" />
              {returns.lead}
              <b>{returns.stages}</b>
            </span>
          )}
        </p>
      </div>
      <StepsTable steps={drawing.steps} />
    </>
  );
});
