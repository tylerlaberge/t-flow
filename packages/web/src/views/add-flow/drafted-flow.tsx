import { observer } from 'mobx-react-lite';
import { useStores } from '../../app/app-context';
import { MOST_CHARACTERS } from '../../stores/add-flow/add-flow-store';
import type { FlowDrawing } from '../../stores/flows/flow-drawing';
import { FlowDrawingView } from '../flows/flow-drawing-view';

/** The flow Claude wrote, drawn as the Flows view draws one, and a box to have it changed in. */
export const DraftedFlow = observer(function DraftedFlow({ drawing }: { drawing: FlowDrawing }) {
  const { addFlow } = useStores();
  return (
    <>
      <section
        className={
          addFlow.isWriting ? 'tf-flow tf-addflow__draft is-old' : 'tf-flow tf-addflow__draft'
        }
        aria-label="The flow Claude wrote"
        tabIndex={-1}
        data-autofocus
      >
        <FlowDrawingView drawing={drawing} explainsShapes />
      </section>
      <div className="tf-field">
        <label className="tf-field__label" htmlFor="add-flow-changes">
          What to change <span className="tf-field__aside">(optional)</span>
        </label>
        <div className="tf-addflow__change">
          <textarea
            className="tf-textarea"
            id="add-flow-changes"
            rows={2}
            maxLength={MOST_CHARACTERS}
            disabled={addFlow.isWriting}
            value={addFlow.changes}
            onChange={(event) => addFlow.writeChanges(event.target.value)}
          />
          <button
            className="tf-btn"
            type="button"
            disabled={!addFlow.canRewrite}
            onClick={addFlow.rewrite}
          >
            Rewrite it
          </button>
        </div>
      </div>
    </>
  );
});
