import { observer } from 'mobx-react-lite';
import { useStores } from '../../app/app-context';
import { Icon } from '../../components/icon/icon';

/** Shown while the server cannot be reached: what the page still shows, and how to bring it back. */
const LinkLostBanner = observer(function LinkLostBanner() {
  const { link } = useStores();
  return (
    <div className="tf-banner tf-banner--offline" role="alert">
      <Icon name="offline" className="tf-banner__icon" />
      <p className="tf-banner__body">
        <span className="tf-banner__title">Link lost</span>
        Can't reach the T-Flow server at <code>{link.host}</code>.
        {link.lastHeard && (
          <>
            {' '}
            What you see is the work as of <span className="tf-mono">{link.lastHeard}</span>.
          </>
        )}{' '}
        If the server stopped, start it again with <code>t-flow start</code>: every agent picks up
        where it left off.
      </p>
      {link.retryLine && <span className="tf-retry">{link.retryLine}</span>}
      <div className="tf-banner__actions">
        <button className="tf-btn tf-btn--sm" type="button" onClick={link.retryNow}>
          <Icon name="refresh" size="sm" />
          Retry now
        </button>
      </div>
    </div>
  );
});

/** Shown once the server is back with the work an earlier one left, and with what of it was lost. */
const RestoredBanner = observer(function RestoredBanner() {
  const { shell } = useStores();
  const report = shell.restored;
  if (!report) return null;
  return (
    <div className="tf-banner tf-banner--restored" role="status">
      <Icon name="save" className="tf-banner__icon" />
      <p className="tf-banner__body">
        <span className="tf-banner__title">Restored</span>
        The server stopped and came back.{report.lost === null && ' Nothing was lost.'}
        {report.lost && (
          <>
            {' '}
            <strong className="is-you">{report.lost.lead}</strong>
            {report.lost.rest}
          </>
        )}
        {report.resumed && (
          <>
            {' '}
            <strong>{report.resumed.lead}</strong>
            {report.resumed.rest}.
          </>
        )}
        {report.gates && <> {report.gates}.</>}
        {report.waiting && (
          <>
            {' '}
            <strong className="is-you">{report.waiting.lead}</strong>
            {report.waiting.rest}
          </>
        )}
      </p>
      <div className="tf-banner__actions">
        <button
          className="tf-btn tf-btn--sm tf-btn--quiet"
          type="button"
          aria-label="Dismiss"
          onClick={shell.dismissRestored}
        >
          <Icon name="x" />
        </button>
      </div>
    </div>
  );
});

/** The slot under the top bar, for what is true of the whole app. */
export const Banners = observer(function Banners() {
  const { link } = useStores();
  return (
    <div className="tf-app__banner">
      {link.isLost && <LinkLostBanner />}
      <RestoredBanner />
    </div>
  );
});
