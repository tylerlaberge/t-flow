import { createContext, useContext } from 'react';
import type { WorkStore } from '../../stores/work/work-store';

/** The store of the piece of work that is open, for every part of its view. */
export const WorkContext = createContext<WorkStore | null>(null);

export function useWork(): WorkStore {
  const work = useContext(WorkContext);
  if (!work) throw new Error('A part of the work view was drawn with no work open.');
  return work;
}
