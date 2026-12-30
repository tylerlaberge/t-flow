import { observer } from 'mobx-react-lite';
import { useStores } from '../../app/app-context';
import { Icon } from '../../components/icon/icon';

interface NoFlowsProps {
  headingLevel: 1 | 2;
}

/** Said in place of flows, on the board and on the Flows view, while there are none. */
export const NoFlows = observer(function NoFlows({ headingLevel }: NoFlowsProps) {
  const { addFlow } = useStores();
  const Heading = headingLevel === 1 ? 'h1' : 'h2';
  return (
    <>
      <div className="tf-empty__lede">
        <Heading className="tf-empty__title">No flows yet.</Heading>
        <p className="tf-empty__text">
          A flow is the stages a piece of work goes through, and the gates where it waits for you.
          Describe one, and Claude writes it.
        </p>
      </div>
      <div className="tf-empty__actions">
        <button
          className="tf-btn tf-btn--chrome tf-btn--lg"
          type="button"
          disabled={!addFlow.canOpen}
          onClick={addFlow.open}
        >
          <Icon name="plus" size="lg" />
          Add a flow
        </button>
      </div>
    </>
  );
});
