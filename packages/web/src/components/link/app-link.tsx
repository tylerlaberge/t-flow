import { observer } from 'mobx-react-lite';
import type { AnchorHTMLAttributes, MouseEvent, Ref } from 'react';
import { useStores } from '../../app/app-context';

interface AppLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  /** An address of the app: `/`, `/flows`, `/work/w1`. */
  href: string;
  ref?: Ref<HTMLAnchorElement>;
}

/** A link to another view of the app. It moves there without loading a new page. */
export const AppLink = observer(function AppLink({ href, onClick, ref, ...rest }: AppLinkProps) {
  const { router } = useStores();

  const follow = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    // A click that asks for a new tab or window is the browser's to carry out.
    const plain = event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey;
    if (event.defaultPrevented || !plain) return;
    event.preventDefault();
    router.go(href);
  };

  return <a {...rest} ref={ref} href={href} onClick={follow} />;
});
