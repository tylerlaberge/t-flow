import type { TimelineNode, TimelineStage } from '../../stores/timeline/timeline';
import { StepNode } from '../node/step-node';

/** The levels a stage's name can take as a heading, under whatever heads its timeline. */
export type StageHeadingLevel = 2 | 3 | 4;

const HEADINGS = { 2: 'h2', 3: 'h3', 4: 'h4' } as const;

interface TimelineStageViewProps {
  stage: TimelineStage;
  isLarge: boolean;
  headingLevel: StageHeadingLevel;
  onJump?: (() => void) | undefined;
}

const classes = (...names: (string | false)[]) => names.filter(Boolean).join(' ');

/** One stage of a timeline: its name over its steps. */
export function TimelineStageView(props: TimelineStageViewProps) {
  const { stage, isLarge, headingLevel, onJump } = props;
  const Heading = HEADINGS[headingLevel];
  return (
    <li className={classes('tf-stage', stage.isDone && 'is-done', stage.isCurrent && 'is-current')}>
      <Heading className="tf-stage__name" title={stage.name}>
        {stage.name}
      </Heading>
      <ol className="tf-stage__steps">
        {stage.nodes.map((node) => (
          <TimelineStep key={node.key} node={node} isLarge={isLarge} onJump={onJump} />
        ))}
      </ol>
    </li>
  );
}

/** One step: its node, and on a large timeline its name and how long it took. */
function TimelineStep(props: {
  node: TimelineNode;
  isLarge: boolean;
  onJump?: (() => void) | undefined;
}) {
  const { node, isLarge, onJump } = props;
  const className = classes(
    'tf-step',
    node.inReturn && 'in-return',
    node.startsReturn && 'is-return-start',
    node.endsReturn && 'is-return-end',
  );
  return (
    // Where there is no room for the names under the marks, a pointer that rests on one is told it.
    <li className={className} title={isLarge ? node.name : undefined}>
      <StepNode doer={node.doer} stateClass={node.stateClass} name={node.name} />
      {node.startsReturn && <i className="tf-return" aria-hidden="true" />}
      {isLarge &&
        (node.href ? (
          <a className="tf-step__name" href={node.href} onClick={onJump}>
            {node.stepName}
          </a>
        ) : (
          <span className="tf-step__name">{node.stepName}</span>
        ))}
      {isLarge && node.meta && <span className="tf-step__meta">{node.meta}</span>}
    </li>
  );
}
