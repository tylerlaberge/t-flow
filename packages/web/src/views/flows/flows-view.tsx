import { observer } from 'mobx-react-lite';
import { useStores } from '../../app/app-context';
import { FlowCardView } from './flow-card-view';
import { FlowsFile } from './flows-file';

/** The Flows view: what the flows file configures, each flow drawn and tabled. Read only. */
export const FlowsView = observer(function FlowsView() {
  const { flowsView } = useStores();
  return (
    <main className="tf-flows">
      <div className="tf-flows__inner">
        <header className="tf-page__head">
          <h1 className="tf-page__title">Flows</h1>
          <p className="tf-page__sub">
            The stages a piece of work goes through, and who does each step. Read only here.
          </p>
        </header>
        <FlowsFile />
        {flowsView.cards.map((card) => (
          <FlowCardView key={card.id} card={card} />
        ))}
      </div>
    </main>
  );
});
