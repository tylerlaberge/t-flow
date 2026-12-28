import { observer } from 'mobx-react-lite';
import { useStores } from '../../app/app-context';
import { Icon } from '../../components/icon/icon';
import { Lettering } from './wordmark';

/** Shown in place of the whole app, in a browser that was not given the key: how to open T-Flow. */
export const NoKeyPage = observer(function NoKeyPage() {
  const { shell } = useStores();
  return (
    <main className="tf-empty tf-nokey">
      <span className="tf-brand tf-brand--hero" aria-hidden="true">
        <Lettering />
        <span className="tf-plate tf-brand__model">{shell.version}</span>
      </span>
      <div className="tf-empty__lede">
        <h1 className="tf-empty__title">This page has no key.</h1>
        <p className="tf-empty__text">
          T-Flow runs agents on this machine, so it answers only a browser that was given its key.
          Run this in the repository, and open the address with the key that it prints:
        </p>
      </div>
      <p className="tf-config">
        <Icon name="terminal" />
        <code className="tf-config__path">t-flow status</code>
      </p>
      <p className="tf-nokey__aside">
        Or ask Claude Code, in the repository, for the address of T-Flow with its key. This page
        opens by itself once the browser has the key.
      </p>
    </main>
  );
});
