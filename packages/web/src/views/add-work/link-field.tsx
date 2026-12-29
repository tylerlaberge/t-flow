import { observer } from 'mobx-react-lite';
import { useStores } from '../../app/app-context';
import { Icon } from '../../components/icon/icon';
import type { DrawnLink } from '../../stores/links/work-links';
import { LinkNote } from './link-note';

/** The link that leads to the work, and under it what T-Flow makes of it. */
export const LinkField = observer(function LinkField() {
  const { lookup, writeLink } = useStores().addWork;
  return (
    <div className="tf-field">
      <label className="tf-field__label" htmlFor="add-work-link">
        Link
      </label>
      <input
        className={
          lookup.problem ? 'tf-input tf-input--mono is-invalid' : 'tf-input tf-input--mono'
        }
        id="add-work-link"
        inputMode="url"
        autoComplete="off"
        spellCheck={false}
        data-autofocus
        value={lookup.typed}
        onChange={(event) => writeLink(event.target.value)}
      />
      {lookup.found ? (
        <FoundLink link={lookup.found} />
      ) : (
        <span className="tf-field__hint">An issue, a ticket, or any other page.</span>
      )}
      <LinkNote />
      {lookup.problem && (
        <p className="tf-add__refusal" role="alert">
          {lookup.problem}
        </p>
      )}
    </div>
  );
});

/** What the link leads to, as far as its address says: T-Flow has not looked. */
function FoundLink({ link }: { link: DrawnLink }) {
  return (
    <section className="tf-found" aria-label="The link">
      <p className="tf-found__link">
        <Icon name={link.icon} />
        <a href={link.href} target="_blank" rel="noreferrer">
          {link.name}
        </a>
        <Icon name="external" size="xs" />
        {link.place && <span className="tf-found__place">{link.place}</span>}
      </p>
      <p>Your agent reads it when it starts, and gives the work its title.</p>
    </section>
  );
}
