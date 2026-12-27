import { observer } from 'mobx-react-lite';
import { useStores } from '../../app/app-context';
import { AppLink } from '../../components/link/app-link';

/** The mark: a circle joined to a diamond across the bar of a T, and a drop leaving the stem. */
export function BrandMark({ definesChrome = false }: { definesChrome?: boolean }) {
  return (
    <svg className="tf-brand__mark" viewBox="0 0 24 24" aria-hidden="true">
      {definesChrome && (
        <defs>
          <linearGradient id="tf-chrome" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f6f9fd" />
            <stop offset=".46" stopColor="#c3cede" />
            <stop offset=".54" stopColor="#8b98ad" />
            <stop offset="1" stopColor="#dfe6f0" />
          </linearGradient>
        </defs>
      )}
      <g fill="url(#tf-chrome)">
        <circle cx="4.4" cy="6" r="3.1" />
        <path d="M19.6 2.4 23.2 6l-3.6 3.6L16 6z" />
        <path d="M6.5 4.8h10.6v2.4H6.5z" />
        <path d="M10.7 6h2.6v9.6h-2.6z" />
        <path d="M12 17c1.4 1.8 2.1 2.9 2.1 3.8a2.1 2.1 0 0 1-4.2 0c0-.9.7-2 2.1-3.8z" />
      </g>
    </svg>
  );
}

/** The wordmark in the top bar: T-FLOW, with its version on a plate. It leads to the board. */
export const Wordmark = observer(function Wordmark() {
  const { shell } = useStores();
  return (
    <AppLink className="tf-brand" href="/" aria-label={`T-Flow ${shell.version}, the board`}>
      <BrandMark definesChrome />
      <span className="tf-brand__name">T-FLOW</span>
      <span className="tf-plate tf-brand__model">{shell.version}</span>
    </AppLink>
  );
});
