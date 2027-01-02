import { observer } from 'mobx-react-lite';
import { useStores } from '../../app/app-context';
import { Modal } from '../../components/dialog/modal';
import { Icon } from '../../components/icon/icon';
import { AppLink } from '../../components/link/app-link';
import { PlainText } from '../../components/plain-text/plain-text';
import { ErrorDetails } from '../../components/went-wrong/error-details';
import type { ErrorReading, ErrorsWork } from '../../stores/errors/error-reading';
import { addressOfWork } from '../../stores/router/route';

/** The list of what went wrong in T-Flow since it was started, opened from the status bar. */
export const ErrorsDialog = observer(function ErrorsDialog() {
  const { errors } = useStores();
  if (!errors.isOpen) return null;
  return (
    <Modal onDismiss={errors.close}>
      <div
        className="tf-dialog tf-ticks"
        role="dialog"
        aria-modal="true"
        aria-labelledby="errors-title"
        aria-describedby="errors-lede"
      >
        <header className="tf-dialog__head">
          <h2 className="tf-dialog__title" id="errors-title">
            Errors
          </h2>
          <span className="tf-topbar__spacer" />
          <button
            className="tf-btn tf-btn--sm tf-btn--icon tf-btn--quiet"
            type="button"
            aria-label="Close"
            onClick={errors.close}
          >
            <Icon name="x" />
          </button>
        </header>
        <div className="tf-dialog__body">
          <p className="tf-errors__note" id="errors-lede">
            {errors.lede}
          </p>
          {errors.count === null ? (
            <p>Nothing went wrong.</p>
          ) : (
            <ul className="tf-errors" aria-label="Errors">
              {errors.all.map((error) => (
                <ErrorItem key={error.id} error={error} />
              ))}
            </ul>
          )}
          {errors.lacks && <p className="tf-errors__note">{errors.lacks}</p>}
        </div>
      </div>
    </Modal>
  );
});

const ErrorItem = observer(function ErrorItem({ error }: { error: ErrorReading }) {
  const { errors } = useStores();
  const { id, message, cause, details, work } = error;
  return (
    <li className="tf-errors__item">
      <p className="tf-errors__when">
        <time dateTime={error.at}>{error.time}</time>
        {work && <AboutWork work={work} />}
      </p>
      <p className="tf-errors__what">{message}</p>
      {cause !== null && (
        <p className="tf-errors__why">
          <PlainText text={cause} />
        </p>
      )}
      <ErrorDetails
        details={details}
        isUnfolded={errors.isUnfolded(id)}
        onToggle={() => errors.toggle(id)}
        onCopy={() => errors.copy(message, details ?? cause)}
      />
    </li>
  );
});

const AboutWork = observer(function AboutWork({ work: { id, title } }: { work: ErrorsWork }) {
  const { errors } = useStores();
  return (
    <span>
      about{' '}
      {id === null ? (
        title
      ) : (
        <AppLink className="tf-errors__work" href={addressOfWork(id)} onClick={errors.close}>
          {title}
        </AppLink>
      )}
    </span>
  );
});
