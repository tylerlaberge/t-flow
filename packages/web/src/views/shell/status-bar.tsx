import { observer } from 'mobx-react-lite';
import { useStores } from '../../app/app-context';
import { UsageMeter } from '../../components/meter/usage-meter';

/** The bar along the bottom: the link to the server, the plan's limits, the day's cost, the version. */
export const StatusBar = observer(function StatusBar() {
  const { link, shell } = useStores();
  const usage = shell.usageToday;
  const heavy = shell.heavyCommands;
  return (
    <footer className="tf-status">
      <span className={link.isLost ? 'tf-status__item is-lost' : 'tf-status__item'}>
        <i className={link.isLost ? 'tf-link-dot is-lost' : 'tf-link-dot'} />
        <b>{link.word}</b> {link.host}
        {link.isLost && link.lastHeard && ` · last heard ${link.lastHeard}`}
      </span>
      {shell.limits.map((level) => (
        <span className="tf-status__item" key={level.name}>
          <UsageMeter level={level} />
        </span>
      ))}
      {heavy && (
        <output
          className="tf-status__item"
          aria-label="Heavy commands"
          title="Heavy commands that run now, of all agents, against the limit of your settings"
        >
          heavy <b>{heavy.reading}</b>
          {heavy.waiting && ` · ${heavy.waiting}`}
        </output>
      )}
      {usage && !link.isLost && (
        <span className="tf-status__item tf-status__item--wide">
          today <b>{usage.tokens}</b> tokens · <b>{usage.cost}</b>
        </span>
      )}
      <span className="tf-status__spacer" />
      <button className="tf-status__item" type="button" onClick={shell.openKeys}>
        <span className="tf-kbd">?</span> keys
      </button>
      <span className="tf-status__item">
        T-FLOW <b>{shell.version}</b>
      </span>
    </footer>
  );
});
