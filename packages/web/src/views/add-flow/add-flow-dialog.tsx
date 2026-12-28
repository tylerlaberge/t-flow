import { observer } from 'mobx-react-lite';
import { type FormEvent, useRef } from 'react';
import { useStores } from '../../app/app-context';
import { Modal } from '../../components/dialog/modal';
import { Icon } from '../../components/icon/icon';
import { StepNode } from '../../components/node/step-node';
import { DescribeFlow } from './describe-flow';
import { DraftedFlow } from './drafted-flow';
import { useFocusWithin } from './use-focus-within';

/** The Add a flow form: describe a flow, see what Claude wrote, and only then add it. */
export const AddFlowDialog = observer(function AddFlowDialog() {
  const { addFlow } = useStores();
  if (!addFlow.isOpen) return null;
  return (
    <Modal onDismiss={addFlow.leave}>
      <AddFlowForm />
    </Modal>
  );
});

const AddFlowForm = observer(function AddFlowForm() {
  const { addFlow } = useStores();
  const { drawing, isWriting, problem } = addFlow;
  const form = useRef<HTMLFormElement>(null);
  useFocusWithin(form);

  const goOn = (event: FormEvent) => {
    event.preventDefault();
    addFlow.goOn();
  };

  return (
    <form
      className={drawing ? 'tf-dialog tf-dialog--wide tf-ticks' : 'tf-dialog tf-ticks'}
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-flow-title"
      aria-busy={isWriting}
      tabIndex={-1}
      ref={form}
      onSubmit={goOn}
    >
      <header className="tf-dialog__head">
        <h2 className="tf-dialog__title" id="add-flow-title">
          Add a flow
        </h2>
        <span className="tf-topbar__spacer" />
        <button
          className="tf-btn tf-btn--sm tf-btn--icon tf-btn--quiet"
          type="button"
          aria-label="Close"
          onClick={addFlow.close}
        >
          <Icon name="x" />
        </button>
      </header>
      <div className="tf-dialog__body">
        {drawing ? <DraftedFlow drawing={drawing} /> : <DescribeFlow />}
        {problem && (
          <div className="tf-add__refusal tf-addflow__problem" role="alert">
            <p>{problem.message}</p>
            {problem.issues.length > 0 && (
              <ul>
                {problem.issues.map((issue) => (
                  <li key={issue}>{issue}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
      <footer className="tf-dialog__foot">
        <p className="tf-dialog__foot-note" role="status">
          {isWriting && (
            <span className="tf-addflow__writing">
              <StepNode doer="agent" stateClass="is-working" size="sm" />
              Claude is writing the flow…
            </span>
          )}
        </p>
        <button className="tf-btn" type="button" onClick={addFlow.close}>
          Cancel
        </button>
        {drawing ? (
          <>
            <button className="tf-btn" type="button" onClick={addFlow.startOver}>
              Start over
            </button>
            <button
              className="tf-btn tf-btn--chrome"
              type="button"
              disabled={!addFlow.canAdd}
              onClick={addFlow.add}
            >
              Add flow
            </button>
          </>
        ) : (
          <button className="tf-btn tf-btn--chrome" type="submit" disabled={!addFlow.canAsk}>
            Write the flow <span className="tf-kbd tf-kbd--on-plate">⌘↵</span>
          </button>
        )}
      </footer>
    </form>
  );
});
