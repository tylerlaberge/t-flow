import { type DiffRow, diffRowName, readDiff } from '../../../../stores/session/diff';

const SIGNS: Record<Exclude<DiffRow['kind'], 'hunk'>, { sign: string; className: string }> = {
  added: { sign: '+', className: 'tf-diff__line is-add' },
  removed: { sign: '−', className: 'tf-diff__line is-del' },
  context: { sign: ' ', className: 'tf-diff__line' },
};

/** The diff of an edit, as a table of its lines: added and removed told apart by sign and by name. */
export function DiffView({ path, diff }: { path: string; diff: string }) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: the lines of a diff are laid out on a grid a table cannot give.
    <div className="tf-diff" role="table" aria-label={`Changes to ${path}`}>
      {readDiff(diff).map((row, place) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a line of a diff is nothing but its place.
        <DiffLine key={place} row={row} />
      ))}
    </div>
  );
}

function DiffLine({ row }: { row: DiffRow }) {
  if (row.kind === 'hunk') {
    return (
      // biome-ignore lint/a11y/useSemanticElements: see above.
      // biome-ignore lint/a11y/useFocusableInteractive: a row of a table to read is not a control.
      <div className="tf-diff__hunk" role="row">
        {/* biome-ignore lint/a11y/useSemanticElements: see above. */}
        <span role="cell">{row.text}</span>
      </div>
    );
  }
  const { sign, className } = SIGNS[row.kind];
  return (
    // biome-ignore lint/a11y/useSemanticElements: see above.
    // biome-ignore lint/a11y/useFocusableInteractive: a row of a table to read is not a control.
    <div className={className} role="row" aria-label={diffRowName(row)}>
      {/* biome-ignore lint/a11y/useSemanticElements: see above. */}
      <span className="tf-diff__no" role="cell">
        {row.oldLine}
      </span>
      {/* biome-ignore lint/a11y/useSemanticElements: see above. */}
      <span className="tf-diff__no" role="cell">
        {row.newLine}
      </span>
      {/* biome-ignore lint/a11y/useSemanticElements: see above. */}
      <span className="tf-diff__sign" role="cell">
        {sign}
      </span>
      {/* biome-ignore lint/a11y/useSemanticElements: see above. */}
      <span className="tf-diff__code" role="cell">
        {row.code}
      </span>
    </div>
  );
}
