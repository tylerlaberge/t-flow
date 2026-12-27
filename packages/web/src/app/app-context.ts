import { createContext, useContext } from 'react';
import type { AppStores } from './app-stores';

/** The stores of the app, for every component under it. */
export const StoresContext = createContext<AppStores | null>(null);

export function useStores(): AppStores {
  const stores = useContext(StoresContext);
  if (!stores) throw new Error('A component that uses the stores was drawn outside the app.');
  return stores;
}
