import { observer } from 'mobx-react-lite';
import { useEffect, useId, useRef } from 'react';
import { Icon } from '../../../components/icon/icon';
import { WhatWentWrong } from '../../../components/went-wrong/what-went-wrong';
import { useWork } from '../work-context';

/**
 * The decision at a gate: Approve, or Request changes with a note. It says where each choice
 * leads, and a request for changes asks for its note before it is sent.
 */
export const Decision = observer(function Decision() {
  const { gate } = useWork();
  const noteId = useId();
  const note = useRef<HTMLTextAreaElement>(null);
  const asksForNote = gate.mode === 'changes';

  // A request for changes puts the human in the note, which it needs.
  const calls = gate.noteCalls;
  useEffect(() => {
    if (calls > 0) note.current?.focus();
  }, [calls]);

  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset would bring a form's frame; this is the footer of the handoff.
    <footer className="tf-decide" role="group" aria-label="Your decision" data-mode={gate.mode}>
      <label className="tf-sr" htmlFor={noteId}>
        Note to the agent
      </label>
      <textarea
        className="tf-textarea tf-decide__note"
        id={noteId}
        ref={note}
        placeholder="A note for the agent. Optional when you approve, needed when you ask for changes."
        value={gate.note}
        disabled={!gate.canAct}
        onChange={(event) => gate.writeNote(event.target.value)}
      />
      {asksForNote && (
        <p className="tf-decide__warn" role="note">
          Asking for changes sends this work <b>{gate.warning.back}</b> and starts{' '}
          <b>{gate.warning.cycle}</b>. The agent keeps what it has learned, and your note opens the
          new cycle.
        </p>
      )}
      <WhatWentWrong of={gate.wentWrong} />
      <div className="tf-decide__row">
        {!asksForNote && (
          <p className="tf-decide__then" role="note">
            <b>Approve</b> {gate.approveLeads}
            {gate.changesLead && (
              <>
                <br />
                <b>Request changes</b> {gate.changesLead}
              </>
            )}
          </p>
        )}
        <div className="tf-decide__acts">
          {asksForNote ? (
            <>
              <button className="tf-btn" type="button" data-decide="cancel" onClick={gate.cancel}>
                Cancel
              </button>
              <button
                className="tf-btn tf-btn--you"
                type="button"
                data-decide="send"
                disabled={!gate.canSendBack}
                onClick={gate.sendBack}
              >
                <Icon name="return" />
                {gate.sendBackLabel}
              </button>
            </>
          ) : (
            <>
              {gate.changesLead && (
                <button
                  className="tf-btn tf-btn--outline-you"
                  type="button"
                  data-decide="changes"
                  title={gate.hints.changes ?? undefined}
                  disabled={!gate.canAct}
                  onClick={gate.askForChanges}
                >
                  <Icon name="return" />
                  Request changes
                </button>
              )}
              <button
                className="tf-btn tf-btn--you"
                type="button"
                data-decide="approve"
                title={gate.hints.approve}
                disabled={!gate.canAct}
                onClick={gate.approve}
              >
                <Icon name="check" />
                Approve <span className="tf-kbd tf-kbd--on-you">⌘↵</span>
              </button>
            </>
          )}
        </div>
      </div>
    </footer>
  );
});
