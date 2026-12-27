import { observer } from 'mobx-react-lite';
import type { KeyboardEvent, ReactNode } from 'react';
import type { WorkTab } from '../../stores/router/route';
import { AttachmentsTab } from './attachments/attachments-tab';
import { DetailsTab } from './details/details-tab';
import { HandoffTab } from './handoff/handoff-tab';
import { HistoryTab } from './history/history-tab';
import { useWork } from './work-context';

function panelOf(tab: WorkTab): ReactNode {
  switch (tab) {
    case 'handoff':
      return <HandoffTab />;
    case 'attachments':
      return <AttachmentsTab />;
    case 'details':
      return <DetailsTab />;
    case 'history':
      return <HistoryTab />;
    default:
      return tab satisfies never;
  }
}

/** The side pane of a piece of work: Handoff, Attachments, Details and History, one at a time. */
export const SidePane = observer(function SidePane() {
  const { pane } = useWork();

  /** The arrow keys move between the tabs, as in any list of tabs. */
  const step = (event: KeyboardEvent) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    pane.stepTab(event.key === 'ArrowRight' ? 1 : -1);
  };

  return (
    <section className="tf-pane" aria-label="About this work">
      <header className="tf-pane__head">
        <div className="tf-tabs" role="tablist" aria-label="About this work" onKeyDown={step}>
          {pane.tabs.map((tab) => (
            <button
              key={tab.id}
              className={tab.isYours ? 'tf-tab is-you' : 'tf-tab'}
              type="button"
              role="tab"
              id={`tab-${tab.id}`}
              aria-selected={tab.isSelected}
              aria-controls="work-panel"
              tabIndex={tab.isSelected ? 0 : -1}
              ref={(button) => {
                // The focus follows the selection when the arrow keys move it.
                if (tab.isSelected && button?.parentElement?.contains(document.activeElement)) {
                  button.focus();
                }
              }}
              onClick={() => pane.pickTab(tab.id)}
            >
              {tab.isYours && <i className="tf-attn__mark" aria-hidden="true" />}
              {tab.label}
              {tab.count !== null && (
                <>
                  {' '}
                  <span className="tf-count">{tab.count}</span>
                </>
              )}
            </button>
          ))}
        </div>
      </header>
      <div
        className="tf-pane__panel"
        role="tabpanel"
        id="work-panel"
        aria-labelledby={`tab-${pane.tab}`}
      >
        {panelOf(pane.tab)}
      </div>
    </section>
  );
});
