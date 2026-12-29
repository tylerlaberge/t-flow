import { observer } from 'mobx-react-lite';
import { Icon } from '../../../components/icon/icon';
import type { Fact } from '../../../stores/work/details-reading';
import { useWork } from '../work-context';

/** What stands after a fact's name: words, links out, something to copy, or nothing yet. */
const FactValue = observer(function FactValue({ fact }: { fact: Fact }) {
  const work = useWork();
  switch (fact.kind) {
    case 'words':
      return (
        <>
          {fact.mono ? <span className="tf-mono">{fact.words}</span> : fact.words}
          {fact.small && (
            <>
              {' '}
              <small>{fact.small}</small>
            </>
          )}
        </>
      );
    case 'links':
      return (
        <ul className="tf-facts__links">
          {fact.links.map((link) => (
            <li key={link.href}>
              <a
                className="tf-ref"
                href={link.href}
                target="_blank"
                rel="noreferrer"
                title={link.hint}
              >
                <Icon name={link.icon} />
                <span>{link.name}</span>
                <Icon name="external" size="xs" />
              </a>{' '}
              {link.place && <small>{link.place}</small>}
            </li>
          ))}
        </ul>
      );
    case 'copy':
      return (
        <button className="tf-ref" type="button" title="Copy" onClick={() => work.copy(fact.text)}>
          <Icon name={fact.icon} />
          <span>{fact.text}</span>
          <Icon name="copy" size="xs" />
        </button>
      );
    case 'none':
      return <small>{fact.small}</small>;
    default:
      return fact satisfies never;
  }
});

/** One fact of a piece of work: its name, and its value. */
export function FactRow({ fact }: { fact: Fact }) {
  return (
    <>
      <dt>{fact.name}</dt>
      <dd>
        <FactValue fact={fact} />
      </dd>
    </>
  );
}
