import { AppLink } from '../../components/link/app-link';

/** Shown in place of the work when the address names none: it never existed, or was discarded. */
export function NoSuchWork() {
  return (
    <main className="tf-lost">
      <h1>No such work</h1>
      <p>This address names no piece of work. It may have been discarded.</p>
      <AppLink className="tf-btn" href="/">
        Back to the board
      </AppLink>
    </main>
  );
}
