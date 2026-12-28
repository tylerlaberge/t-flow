import { observer } from 'mobx-react-lite';
import { useRef } from 'react';
import { useStores } from '../../app/app-context';
import { MOST_CHARACTERS } from '../../stores/add-flow/add-flow-store';
import type { FlowExample } from '../../stores/add-flow/flow-examples';

/** The box a flow is described in, with descriptions to start from. */
export const DescribeFlow = observer(function DescribeFlow() {
  const { addFlow } = useStores();
  const box = useRef<HTMLTextAreaElement>(null);

  const take = (example: FlowExample) => {
    addFlow.takeExample(example);
    box.current?.focus();
  };

  return (
    <>
      <p className="tf-addflow__lede">
        Say what the work is, what the agent does and where you want to approve. Claude writes the
        flow, and you see it before it is added.
      </p>
      <div className="tf-field">
        <label className="tf-field__label" htmlFor="add-flow-description">
          Describe the flow
        </label>
        <textarea
          className="tf-textarea"
          id="add-flow-description"
          ref={box}
          rows={9}
          maxLength={MOST_CHARACTERS}
          data-autofocus
          disabled={addFlow.isWriting}
          value={addFlow.description}
          onChange={(event) => addFlow.write(event.target.value)}
        />
      </div>
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would bring a form's frame; this is a line of buttons. */}
      <div className="tf-addflow__examples" role="group" aria-label="Examples">
        <span className="tf-field__label">Start from an example</span>
        {addFlow.examples.map((example) => (
          <button
            key={example.name}
            className="tf-btn tf-btn--sm"
            type="button"
            disabled={!addFlow.canTakeExample}
            onClick={() => take(example)}
          >
            {example.name}
          </button>
        ))}
      </div>
    </>
  );
});
