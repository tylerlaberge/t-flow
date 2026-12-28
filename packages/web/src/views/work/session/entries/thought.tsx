import type { EntryOf } from '@t-flow/contract';
import { observer } from 'mobx-react-lite';
import { Fold } from '../../../../components/fold/fold';
import { Icon } from '../../../../components/icon/icon';
import { useWork } from '../../work-context';

/** A thought of the agent's, folded to a line that says how long it took. */
export const Thought = observer(function Thought({ entry }: { entry: EntryOf<'thinking'> }) {
  const { session } = useWork();
  const line = `Thought for ${entry.seconds}s`;
  return (
    <Fold
      className="tf-think"
      name={line}
      isOpen={session.isOpen(entry.id)}
      onToggle={() => session.toggle(entry.id)}
      summary={
        <>
          <Icon name="think" size="sm" />
          {line}
          {entry.text && <Icon name="chevron-right" size="xs" className="tf-tool__chev" />}
        </>
      }
    >
      {entry.text && <p className="tf-think__body">{entry.text}</p>}
    </Fold>
  );
});
