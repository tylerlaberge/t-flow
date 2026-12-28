import type { EntryOf } from '@t-flow/contract';
import { observer } from 'mobx-react-lite';
import { Fold } from '../../../../components/fold/fold';
import { Icon } from '../../../../components/icon/icon';
import { useWork } from '../../work-context';

/** What the agent was told at a step: a line under the step's marker that opens to the words. */
export const Told = observer(function Told({ entry }: { entry: EntryOf<'instruction'> }) {
  const { session } = useWork();
  const step = session.markers?.stepLabel(entry) ?? '';
  return (
    <Fold
      className="tf-think tf-told"
      name={`What the agent was told: ${step}`}
      isOpen={session.isOpen(entry.id)}
      onToggle={() => session.toggle(entry.id)}
      summary={
        <>
          <Icon name="message" size="sm" />
          What the agent was told
          <Icon name="chevron-right" size="xs" className="tf-tool__chev" />
        </>
      }
    >
      <p className="tf-think__body">{entry.text}</p>
    </Fold>
  );
});
