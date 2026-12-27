import { observer } from 'mobx-react-lite';
import { useWork } from '../work-context';
import { Decision } from './decision';
import { HandoffBody, HandoffHead } from './handoff-article';
import { Nothing } from './nothing';
import { OutcomeFooter } from './outcome-footer';
import { OwnStep } from './own-step';

/**
 * The Handoff tab: what the agent handed over for the human to judge, and under it, always in
 * view, the decision. With no gate open it says so, and keeps the last handoff readable.
 */
export const HandoffTab = observer(function HandoffTab() {
  const work = useWork();
  const view = work.pane.handoffView;
  if (!view) return null;
  switch (view.kind) {
    case 'gate':
      return (
        <div className="tf-handoff">
          <HandoffHead handoff={view.handoff} kicker={work.gate.kicker} />
          <HandoffBody handoff={view.handoff} />
          <Decision />
        </div>
      );
    case 'own-step':
      return <OwnStep />;
    case 'decided':
      return (
        <div className="tf-handoff">
          {view.outcome.judged && (
            <>
              <HandoffHead handoff={view.outcome.judged} kicker="Judged" isPast />
              <HandoffBody handoff={view.outcome.judged} />
            </>
          )}
          <OutcomeFooter outcome={view.outcome} />
        </div>
      );
    case 'earlier':
      return (
        <div className="tf-handoff">
          <p className="tf-handoff__none tf-notice">
            <b>{view.gateIsOpen ? 'This is an earlier handoff.' : 'This handoff was decided.'}</b>
            <button className="tf-btn tf-btn--sm" type="button" onClick={work.pane.unpinHandoff}>
              {view.gateIsOpen ? 'Show what waits on you' : 'Show where the work is now'}
            </button>
          </p>
          <section className="tf-handoff__past" aria-label="Earlier handoff">
            <HandoffHead handoff={view.handoff} kicker="Earlier handoff" isPast />
            <HandoffBody handoff={view.handoff} />
          </section>
        </div>
      );
    case 'nothing':
      return <Nothing notice={view.notice} last={view.last} />;
    default:
      return view satisfies never;
  }
});
