import { observer } from 'mobx-react-lite';
import { useId } from 'react';
import { useStores } from '../../app/app-context';
import { Icon } from '../../components/icon/icon';
import type { FlowCard } from '../../stores/flows/flows-view-store';
import { FlowDrawingView } from './flow-drawing-view';

/** One configured flow, drawn, with how much work follows it and where it is in the flows file. */
export const FlowCardView = observer(function FlowCardView({ card }: { card: FlowCard }) {
  const { flowsView } = useStores();
  const nameId = useId();
  return (
    <section className="tf-flow" aria-labelledby={nameId}>
      <FlowDrawingView
        drawing={card.drawing}
        nameId={nameId}
        mark={card.isDefault && <span className="tf-tag tf-tag--chrome">Default</span>}
        more={card.onTheBoard}
        ofRepositories={card.unknown}
        explainsShapes={card.explainsShapes}
      />
      <footer className="tf-flow__foot">
        <Icon name="file" size="sm" />
        <span className="tf-mono">{flowsView.file}</span>
        <span>
          under <span className="tf-mono">{card.key}</span>
        </span>
      </footer>
    </section>
  );
});
