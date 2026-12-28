import { observer } from 'mobx-react-lite';
import { useStores } from '../../app/app-context';
import { Icon } from '../../components/icon/icon';
import { FlowCardView } from './flow-card-view';
import { FlowsFile } from './flows-file';
import { NoFlows } from './no-flows';

/** The Flows view: what the flows file configures, each flow drawn and tabled, and adding one. */
export const FlowsView = observer(function FlowsView() {
  const { flowsView, addFlow } = useStores();
  return (
    <main className="tf-flows">
      <div className="tf-flows__inner">
        <header className="tf-page__head">
          <h1 className="tf-page__title">Flows</h1>
          <p className="tf-page__sub">
            The stages a piece of work goes through, and who does each step.
          </p>
          {!flowsView.isEmpty && (
            <button
              className="tf-btn tf-btn--chrome tf-page__act"
              type="button"
              disabled={!addFlow.canOpen}
              onClick={addFlow.open}
            >
              <Icon name="plus" />
              Add a flow
            </button>
          )}
        </header>
        <FlowsFile />
        {flowsView.isEmpty && (
          <div className="tf-empty tf-empty--in-page">
            <NoFlows headingLevel={2} />
          </div>
        )}
        {flowsView.cards.map((card) => (
          <FlowCardView key={card.id} card={card} />
        ))}
      </div>
    </main>
  );
});
