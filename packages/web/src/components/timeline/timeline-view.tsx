import type { Timeline } from '../../stores/timeline/timeline';
import { type StageHeadingLevel, TimelineStageView } from './timeline-stage-view';

interface TimelineViewProps {
  timeline: Timeline;
  /** `row` beside a row's text, `large` with every step named under its node. */
  size: 'row' | 'large';
  /** The level of the stage names as headings, under whatever heads this timeline. */
  headingLevel: StageHeadingLevel;
  /** True when words beside it already say everything it shows. */
  decorative?: boolean;
  /** Told when a finished step is pressed, before the browser goes to where that began. */
  onJump?: () => void;
}

/**
 * A timeline: a column per stage, a node per step. The list is named for where the work
 * stands, and each node for its step, since a shape cannot be heard.
 */
export function TimelineView(props: TimelineViewProps) {
  const { timeline, size, headingLevel, decorative, onJump } = props;
  const isLarge = size === 'large';
  const sizeClass = isLarge ? 'tf-timeline--lg' : timeline.isDense ? 'tf-timeline--dense' : '';
  return (
    <>
      <ol
        className={`tf-timeline ${sizeClass}`.trim()}
        style={{ gridTemplateColumns: isLarge ? timeline.largeColumns : timeline.rowColumns }}
        aria-label={decorative ? undefined : timeline.name}
        aria-hidden={decorative ? 'true' : undefined}
      >
        {timeline.stages.map((stage) => (
          <TimelineStageView
            key={stage.key}
            stage={stage}
            isLarge={isLarge}
            headingLevel={headingLevel}
            onJump={onJump}
          />
        ))}
      </ol>
      {timeline.sentBack && !decorative && (
        <span className="tf-sr" role="img" aria-label={timeline.sentBack} />
      )}
    </>
  );
}
