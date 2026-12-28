import { observer } from 'mobx-react-lite';
import { Icon } from '../../components/icon/icon';
import { useWork } from './work-context';

/** The menu of what is rarely done to a piece of work: stop it and discard it. */
export const MoreMenu = observer(function MoreMenu() {
  const { discard, canDiscard } = useWork();
  return (
    <div className="tf-whead__more">
      <button
        className="tf-btn tf-btn--sm tf-btn--icon"
        type="button"
        aria-label="More: stop and discard"
        aria-haspopup="menu"
        aria-expanded={discard.menuIsOpen}
        onClick={discard.toggleMenu}
      >
        <Icon name="more" />
      </button>
      {discard.menuIsOpen && (
        <>
          <div className="tf-backdrop" aria-hidden="true" onClick={discard.closeMenu} />
          <div className="tf-pop tf-menu" role="menu" aria-label="More">
            <button
              className="tf-menu__item is-fail"
              type="button"
              role="menuitem"
              // biome-ignore lint/a11y/noAutofocus: a menu that opens takes the focus to its first item.
              autoFocus
              disabled={!canDiscard}
              onClick={discard.ask}
            >
              <Icon name="trash" />
              Stop and discard
            </button>
          </div>
        </>
      )}
    </div>
  );
});
