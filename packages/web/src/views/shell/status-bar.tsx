import { observer } from 'mobx-react-lite';
import { useStores } from '../../app/app-context';
import { Icon } from '../../components/icon/icon';
import { UsageMeter } from '../../components/meter/usage-meter';

/**
 * The bar along the bottom: the link to the server, what went wrong in it, what agents may do without
 * asking, the plan's limits, the day's cost, the version.
 */
export const StatusBar = observer(function StatusBar() {
  const { errors, link, shell } = useStores();
  const usage = shell.usageToday;
  const { heavyCommands: heavy, permissions } = shell;
  return (
    <footer className="tf-status">
      <span className={link.isLost ? 'tf-status__item is-lost' : 'tf-status__item'}>
        <i className={link.isLost ? 'tf-link-dot is-lost' : 'tf-link-dot'} />
        <b>{link.word}</b> <span className="tf-status__host">{link.host}</span>
        {link.isLost && link.lastHeard && ` · last heard ${link.lastHeard}`}
      </span>
      {errors.count && (
        <button
          className={errors.isNews ? 'tf-status__item is-news' : 'tf-status__item'}
          type="button"
          title="What went wrong in T-Flow since it was started"
          onClick={errors.open}
        >
          <Icon name="warning" size="xs" /> {errors.count}
        </button>
      )}
      {permissions && (
        <output
          className={permissions.isWarning ? 'tf-status__item is-warning' : 'tf-status__item'}
          aria-label="Permissions"
          title={permissions.inWords}
        >
          permissions <b>{permissions.name}</b>
        </output>
      )}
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
      <span className="tf-status__item tf-status__version">
        T-FLOW <b>{shell.version}</b>
      </span>
    </footer>
  );
});
