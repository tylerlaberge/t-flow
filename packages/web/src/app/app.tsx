import { observer } from 'mobx-react-lite';
import type { ReactNode } from 'react';
import type { Route } from '../stores/router/route';
import { AddFlowDialog } from '../views/add-flow/add-flow-dialog';
import { AddWorkDialog } from '../views/add-work/add-work-dialog';
import { BoardView } from '../views/board/board-view';
import { FlowsView } from '../views/flows/flows-view';
import { Banners } from '../views/shell/banners';
import { KeysSheet } from '../views/shell/keys-sheet';
import { NoKeyPage } from '../views/shell/no-key-page';
import { StatusBar } from '../views/shell/status-bar';
import { TopBar } from '../views/shell/top-bar';
import { TrustDialog } from '../views/trust/trust-dialog';
import { WorkView } from '../views/work/work-view';
import { StoresContext } from './app-context';
import type { AppStores } from './app-stores';

function viewOf(route: Route): ReactNode {
  switch (route.view) {
    case 'board':
      return <BoardView />;
    case 'flows':
      return <FlowsView />;
    case 'work':
      return <WorkView />;
    default:
      return route satisfies never;
  }
}

/**
 * The app: the frame that is the same on every view, the view the address names, and the dialogs.
 * A browser without the key gets none of it, and is told how to get the key. In a repository the
 * human does not trust yet, the question whether they do takes the place of every other dialog.
 */
export const App = observer(function App({ stores }: { stores: AppStores }) {
  if (stores.link.hasNoKey) {
    return (
      <StoresContext value={stores}>
        <NoKeyPage />
      </StoresContext>
    );
  }
  return (
    <StoresContext value={stores}>
      <div className="tf-app">
        <TopBar />
        <Banners />
        {viewOf(stores.router.route)}
        <StatusBar />
      </div>
      {stores.trust.isAsked ? (
        <TrustDialog />
      ) : (
        <>
          <AddWorkDialog />
          <AddFlowDialog />
          <KeysSheet />
        </>
      )}
    </StoresContext>
  );
});
