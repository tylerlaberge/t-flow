import { createRoot } from 'react-dom/client';
import { App } from './app/app';
import { AppServices } from './app/app-services';
import { AppStores } from './app/app-stores';
import './styles/index.css';

// The composition root: the services, then the stores over them, then the page.
const stores = new AppStores(new AppServices());
stores.mount();

const root = document.getElementById('app');
if (!root) throw new Error('The page has no element to draw the app in.');
createRoot(root).render(<App stores={stores} />);
