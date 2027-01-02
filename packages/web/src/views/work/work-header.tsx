import { observer } from 'mobx-react-lite';
import { useRef } from 'react';
import { useStores } from '../../app/app-context';
import { FlowMark } from '../../components/flow-mark/flow-mark';
import { Icon } from '../../components/icon/icon';
import { LinkList } from '../../components/links/link-list';
import { UsageMeter } from '../../components/meter/usage-meter';
import { TimelineView } from '../../components/timeline/timeline-view';
import { TurnTag } from '../../components/turn/turn-tag';
import { MoreMenu } from './more-menu';
import { useMarks } from './use-marks';
import { useWork } from './work-context';

/** The header of a piece of work: whose turn it is, what it is, where it lives, and its timeline. */
export const WorkHeader = observer(function WorkHeader() {
  const { room } = useStores();
  const store = useWork();
  const { work, reading, header, timeline, composer } = store;
  const element = useRef<HTMLDivElement>(null);
  useMarks(element, room.namesSteps ? timeline : null);
  if (!work || !reading || !header) return null;
  const { turn } = header;
  const { first, more } = reading.links;
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset would bring a form's frame; this is the header of the work.
    <div className="tf-whead" ref={element} role="group" aria-label="This work">
      <div className="tf-whead__top">
        <span className="tf-whead__turn">
          <TurnTag label={turn.label} tone={turn.tone} />
          {!reading.isDone && (
            <span className="tf-whead__step" title={reading.stageAndStep}>
              <span>{work.stage} ·</span> <span>{work.step}</span>
            </span>
          )}
        </span>
        <h1 className="tf-whead__title" title={work.title}>
          {work.title}
        </h1>
        <div className="tf-whead__actions">
          {composer.canPause && (
            <button
              className="tf-btn tf-btn--sm"
              type="button"
              disabled={!store.canAct}
              onClick={composer.pause}
            >
              <Icon name="pause" size="sm" />
              Pause
            </button>
          )}
          {composer.canResume && (
            <button
              className="tf-btn tf-btn--sm"
              type="button"
              disabled={!store.canAct}
              onClick={composer.resume}
            >
              <Icon name="play" size="sm" />
              Resume
            </button>
          )}
          <MoreMenu />
        </div>
        <div className="tf-whead__refs">
          <FlowMark name={work.flow.name} inWords={reading.flowInWords} />
          <LinkList links={first} asChips />
          {more && (
            <button
              className="tf-ref tf-ref--chip"
              type="button"
              aria-label={more.inWords}
              title={`${more.inWords}. See the details.`}
              onClick={() => store.pane.pickTab('details')}
            >
              {more.short}
            </button>
          )}
          <button
            className="tf-ref tf-ref--chip"
            type="button"
            aria-label={`Copy the branch name ${work.branch}`}
            title="Copy the branch name"
            onClick={() => store.copy(work.branch)}
          >
            <Icon name="branch" />
            <span>{work.branch}</span>
          </button>
          {reading.cycleChip && (
            <button
              className="tf-cycle"
              type="button"
              title={`${reading.changesRequested ?? ''}. See the history.`}
              onClick={() => store.pane.pickTab('history')}
            >
              <Icon name="cycle" />
              {reading.cycleChip}
            </button>
          )}
          <span className="tf-whead__sep" />
          <span className="tf-clock" title={`Running for ${header.running}`}>
            <Icon name="clock" size="xs" /> {header.running}
          </span>
          <span className="tf-clock">{header.tokens}</span>
          {header.context && (
            <span className="tf-clock">
              <UsageMeter level={header.context} />
            </span>
          )}
        </div>
      </div>
      {store.hold && !reading.isDone && (
        <p className="tf-whead__hold" role="status">
          <Icon name="pause" size="sm" />
          {store.hold.inWords}. Nothing can be done to this work until that changes.
        </p>
      )}
      {timeline && (
        <TimelineView
          timeline={timeline}
          size="large"
          headingLevel={2}
          onJump={store.pane.showSession}
        />
      )}
    </div>
  );
});
