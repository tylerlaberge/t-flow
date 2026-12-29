import type { DrawnLink } from '../../stores/links/work-links';
import { Icon } from '../icon/icon';

interface LinkListProps {
  links: DrawnLink[];
  /** Drawn as chips, as the header of a piece of work has them. */
  asChips?: boolean;
}

/** Links of a piece of work, side by side. Each opens where it leads, in a tab of its own. */
export function LinkList({ links, asChips = false }: LinkListProps) {
  if (links.length === 0) return null;
  return (
    <ul className="tf-links" aria-label="Links">
      {links.map((link) => (
        <li key={link.href}>
          <a
            className={asChips ? 'tf-ref tf-ref--chip' : 'tf-ref'}
            href={link.href}
            target="_blank"
            rel="noreferrer"
            title={link.hint}
          >
            <Icon name={link.icon} />
            <span>{link.name}</span>
            {asChips && <Icon name="external" size="xs" />}
          </a>
        </li>
      ))}
    </ul>
  );
}
