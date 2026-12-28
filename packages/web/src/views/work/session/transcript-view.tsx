import { observer } from 'mobx-react-lite';
import { Icon } from '../../../components/icon/icon';
import { StepNode } from '../../../components/node/step-node';
import { useWork } from '../work-context';
import { ToolRun } from './entries/tool-run';
import { TranscriptEntry } from './transcript-entry';
import { useFollowing } from './use-following';

/** The transcript, in a pane that keeps its newest line in view until the human scrolls away. */
export const TranscriptView = observer(function TranscriptView() {
  const { session } = useWork();
  const { pane, onScroll } = useFollowing(session);
  return (
    <div className="tf-pane__body" ref={pane} onScroll={onScroll}>
      <div className="tf-log" role="log" aria-label="Session transcript">
        {session.transcript.map((item) =>
          item.kind === 'calls' ? (
            <ToolRun key={item.id} run={item} />
          ) : (
            <TranscriptEntry key={item.id} entry={item.entry} />
          ),
        )}
        <Tail />
      </div>
    </div>
  );
});

/** The quiet line at the foot of the log: the agent at work, or why nothing is being written. */
const Tail = observer(function Tail() {
  const tail = useWork().session.tail;
  if (!tail) return null;
  switch (tail.kind) {
    case 'working':
      return (
        <p className="tf-working" aria-live="polite">
          <StepNode doer="agent" stateClass="is-working" size="sm" />
          <span>
            {tail.text}
            <span className="tf-caret" />
          </span>
          <span className="tf-working__hint">
            <span className="tf-kbd">esc</span> to interrupt
          </span>
        </p>
      );
    case 'idle':
      return (
        <p className="tf-working is-idle">
          <Icon name="pause" size="sm" />
          {tail.text}
        </p>
      );
    default:
      return tail.kind satisfies never;
  }
});
