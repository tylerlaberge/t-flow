import { AppLink } from '../../components/link/app-link';
import { LinkList } from '../../components/links/link-list';
import type { BoardRow } from '../../stores/board/board-row';

/** What a row's work is linked to: the first few, and a way to the rest. */
export function RowLinks({ row }: { row: BoardRow }) {
  const { first, more } = row.reading.links;
  return (
    <>
      <LinkList links={first} />
      {more && (
        <AppLink
          className="tf-ref tf-row__more"
          href={row.hrefOfDetails}
          aria-label={more.inWords}
          title={more.inWords}
        >
          {more.short}
        </AppLink>
      )}
    </>
  );
}
