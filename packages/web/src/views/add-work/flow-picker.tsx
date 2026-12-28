import { observer } from 'mobx-react-lite';
import type { KeyboardEvent } from 'react';
import { useStores } from '../../app/app-context';
import { TimelineView } from '../../components/timeline/timeline-view';
import type { FlowOption } from '../../stores/add-work/flow-choice-store';

/** The flows to pick from, each drawn with its own shape. One flow is no choice. */
export const FlowPicker = observer(function FlowPicker() {
  const { flowChoice, lacksFlow } = useStores().addWork;
  const options = flowChoice.options;

  if (lacksFlow !== null) {
    return (
      <div className="tf-field">
        <span className="tf-field__label">Flow</span>
        <p className="tf-add__lacks" role="alert">
          No flow is for {lacksFlow} yet. Add one on the Flows page, or pick another repository.
        </p>
      </div>
    );
  }

  if (options.length === 0) {
    return flowChoice.flow ? (
      <p className="tf-field__hint">Follows the {flowChoice.flow.name} flow.</p>
    ) : null;
  }

  /** The arrow keys move the pick, as they do in any group of radio buttons. */
  const step = (event: KeyboardEvent) => {
    const forward = event.key === 'ArrowDown' || event.key === 'ArrowRight';
    const back = event.key === 'ArrowUp' || event.key === 'ArrowLeft';
    if (!forward && !back) return;
    event.preventDefault();
    flowChoice.step(forward ? 1 : -1);
  };

  return (
    <div className="tf-field">
      <span className="tf-field__label">Flow</span>
      <div className="tf-flowpick" role="radiogroup" aria-label="Flow" onKeyDown={step}>
        {options.map((option) => (
          <FlowOptionView key={option.id} option={option} />
        ))}
      </div>
    </div>
  );
});

const FlowOptionView = observer(function FlowOptionView({ option }: { option: FlowOption }) {
  const { flowChoice } = useStores().addWork;

  const pickWithSpace = (event: KeyboardEvent) => {
    if (event.key !== ' ') return;
    event.preventDefault();
    flowChoice.pick(option.id);
  };

  return (
    // biome-ignore lint/a11y/useSemanticElements: a radio input cannot hold the timeline that shows the flow's shape.
    <div
      className={option.isPicked ? 'tf-flowpick__opt is-on' : 'tf-flowpick__opt'}
      role="radio"
      aria-checked={option.isPicked}
      tabIndex={option.isPicked ? 0 : -1}
      ref={(element) => {
        // The focus follows the pick when the arrow keys move it.
        if (option.isPicked && element?.parentElement?.contains(document.activeElement)) {
          element.focus();
        }
      }}
      onClick={() => flowChoice.pick(option.id)}
      onKeyDown={pickWithSpace}
    >
      <span className="tf-flowpick__radio" />
      <span>
        <span className="tf-flowpick__name">
          {option.name} {option.isDefault && <span className="tf-tag">Default</span>}
        </span>{' '}
        <span className="tf-flowpick__sum">{option.summary}</span>
        <span className="tf-flowpick__sum tf-flowpick__takes">{option.takes}</span>
      </span>
      <TimelineView timeline={option.timeline} size="row" headingLevel={3} decorative />
    </div>
  );
});
