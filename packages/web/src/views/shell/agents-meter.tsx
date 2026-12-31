import { observer } from 'mobx-react-lite';
import { useStores } from '../../app/app-context';

/** How many agents run against the limit, and how much work is queued: `4/4 +1 queued`. */
export const AgentsMeter = observer(function AgentsMeter() {
  const { meter } = useStores().shell;
  if (!meter) return null;
  return (
    <span className="tf-cap" title={meter.inWords}>
      <span className="tf-caps tf-cap__label" aria-hidden="true">
        Agents
      </span>
      <span className="tf-cap__pips" aria-hidden="true">
        {meter.pips.map((isOn, place) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a pip is nothing but its place.
          <i key={place} className={isOn ? 'is-on' : undefined} />
        ))}
      </span>
      <span className="tf-cap__reading" role="status" aria-label="Agents">
        <span className="tf-cap__num">{meter.reading}</span>
        {meter.queued && (
          <>
            {' '}
            <span className="tf-mono">
              {meter.queued.count} <span className="tf-topbar__aside">{meter.queued.word}</span>
            </span>
          </>
        )}
      </span>
    </span>
  );
});
