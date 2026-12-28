import { observer } from 'mobx-react-lite';
import { useStores } from '../../app/app-context';
import { AppLink } from '../../components/link/app-link';

/** The scan lines the name is drawn in, from the top. The third is the one that is torn. */
const SCAN_LINES = [
  'M0 1h22v3h-22z',
  'M1 5h22v3h-22zM33 5h15v3h-15zM51 5h6v3h-6zM68 5h19v3h-19zM90 5h6v3h-6zM108 5h6v3h-6z',
  'M8 9h9v3h-9zM18 9h2v3h-2zM21 9h9v3h-9zM35 9h6v3h-6zM53 9h6v3h-6zM70 9h6v3h-6zM83 9h6v3h-6zM92 9h6v3h-6zM110 9h6v3h-6zM117 9h3v3h-3zM121 9h1v3h-1z',
  'M8 13h7v3h-7zM33 13h13v3h-13zM51 13h6v3h-6zM68 13h6v3h-6zM81 13h6v3h-6zM90 13h6v3h-6zM99 13h6v3h-6zM108 13h6v3h-6z',
  'M9 17h7v3h-7zM33 17h6v3h-6zM51 17h6v3h-6zM68 17h6v3h-6zM81 17h6v3h-6zM90 17h6v3h-6zM99 17h6v3h-6zM108 17h6v3h-6z',
  'M8 21h7v3h-7zM33 21h6v3h-6zM51 21h14v3h-14zM68 21h19v3h-19zM90 21h24v3h-24z',
];

/** The name, T-FLOW, as a signal with one line torn loose: it is the hyphen, and runs on. */
export function Lettering() {
  return (
    <svg className="tf-brand__name" viewBox="0 0 122 24" aria-hidden="true">
      <desc>T-FLOW</desc>
      {SCAN_LINES.map((line) => (
        <path key={line} d={line} />
      ))}
    </svg>
  );
}

/** The wordmark in the top bar: T-FLOW, with its version on a plate. It leads to the board. */
export const Wordmark = observer(function Wordmark() {
  const { shell } = useStores();
  return (
    <AppLink className="tf-brand" href="/" aria-label={`T-Flow ${shell.version}, the board`}>
      <Lettering />
      <span className="tf-plate tf-brand__model">{shell.version}</span>
    </AppLink>
  );
});
