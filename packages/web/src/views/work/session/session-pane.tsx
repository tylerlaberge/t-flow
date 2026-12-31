import { observer } from 'mobx-react-lite';
import { Icon } from '../../../components/icon/icon';
import { StepNode } from '../../../components/node/step-node';
import { useWork } from '../work-context';
import { Composer } from './composer';
import { QueuedMessages } from './queued-messages';
import { TodoStrip } from './todo-strip';
import { TranscriptView } from './transcript-view';

/** What the element of the session is called, for the tab that opens it. */
export const SESSION_PANE_ID = 'work-session';

/**
 * The agent's session: its transcript as a Claude Code session shows it, and under it the todo
 * strip, the messages it has not read yet, and the composer.
 */
export const SessionPane = observer(function SessionPane() {
  const { session, composer, reading } = useWork();
  const status = session.status;
  return (
    <section className="tf-pane tf-session" id={SESSION_PANE_ID} aria-label="The agent's session">
      <header className="tf-pane__head">
        <span className="tf-caps tf-pane__title">
          <Icon name="agent" />
          Session
        </span>
        {status && reading && (
          <span className={`tf-pane__status ${status.tone}`.trim()} role="status">
            <StepNode doer={reading.doer} stateClass={reading.standing.nodeClass} size="xs" />
            {status.text}
          </span>
        )}
        <span className="tf-pane__spacer" />
        {session.offersFollow && (
          <button
            className="tf-btn tf-btn--sm tf-btn--quiet"
            type="button"
            aria-pressed={session.following}
            title="Keep the newest line in view"
            onClick={session.follow}
          >
            {session.following && <Icon name="check" size="sm" />}
            Follow
          </button>
        )}
        <button
          className="tf-btn tf-btn--sm tf-btn--quiet"
          type="button"
          title="Fold every tool call"
          onClick={session.foldAll}
        >
          Fold all
        </button>
      </header>
      <TranscriptView />
      <TodoStrip />
      <QueuedMessages />
      {composer.isShown && <Composer />}
    </section>
  );
});
