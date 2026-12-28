import { observer } from 'mobx-react-lite';
import { Icon } from '../../../components/icon/icon';
import { AppLink } from '../../../components/link/app-link';
import { StepNode } from '../../../components/node/step-node';
import type { Outcome } from '../../../stores/work/outcome';
import { useWork } from '../work-context';

/** What the footer says once the human has decided, and the way on to the next thing waiting. */
export const OutcomeFooter = observer(function OutcomeFooter({ outcome }: { outcome: Outcome }) {
  const { gate } = useWork();
  const approved = outcome.kind === 'approved';
  const next = gate.next;
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset would bring a form's frame; this is the footer of the handoff.
    <footer
      className="tf-decide"
      role="group"
      aria-label="Your decision"
      data-mode={approved ? 'approved' : 'returned'}
    >
      <p className={approved ? 'tf-decide__done is-approved' : 'tf-decide__done is-returned'}>
        <StepNode doer="human" stateClass={approved ? 'is-done' : 'is-returned'} />
        <span role="status">
          <b>{outcome.lead}</b> {outcome.rest}
        </span>
        {next && (
          <AppLink className="tf-btn tf-btn--sm tf-btn--you" href={next.href}>
            Next: {next.todo}
            <Icon name="arrow-right" size="sm" />
          </AppLink>
        )}
      </p>
    </footer>
  );
});
