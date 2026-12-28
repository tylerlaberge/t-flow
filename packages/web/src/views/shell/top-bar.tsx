import { observer } from 'mobx-react-lite';
import { useStores } from '../../app/app-context';
import { Icon } from '../../components/icon/icon';
import { AppLink } from '../../components/link/app-link';
import { AgentsMeter } from './agents-meter';
import { AllAgents } from './all-agents';
import { AttentionPill } from './attention-pill';
import { Wordmark } from './wordmark';

/** The top bar, the same on every view: where you are, what waits on you, and Add work. */
export const TopBar = observer(function TopBar() {
  const { shell, addWork } = useStores();
  return (
    <header className="tf-topbar">
      <Wordmark />
      {shell.repository && (
        <span className="tf-project" title="The repository this server was started in">
          <Icon name="folder" size="sm" />
          <b>{shell.repository}</b>
        </span>
      )}
      <nav className="tf-nav tf-tabs" aria-label="Views">
        <AppLink
          className={shell.currentView === 'board' ? 'tf-tab is-current' : 'tf-tab'}
          href="/"
          aria-current={shell.isOnTheBoard ? 'page' : undefined}
        >
          Board
        </AppLink>
        <AppLink
          className={shell.currentView === 'flows' ? 'tf-tab is-current' : 'tf-tab'}
          href="/flows"
          aria-current={shell.currentView === 'flows' ? 'page' : undefined}
        >
          Flows
        </AppLink>
      </nav>
      <span className="tf-topbar__spacer" />
      <AgentsMeter />
      <AllAgents />
      <AttentionPill />
      <button
        className="tf-btn tf-btn--chrome"
        type="button"
        disabled={!addWork.canOpen}
        title={addWork.comesFirst ?? undefined}
        onClick={addWork.open}
      >
        <Icon name="plus" />
        Add work <span className="tf-kbd tf-kbd--on-plate">A</span>
      </button>
    </header>
  );
});
