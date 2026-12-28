/** Said in place of the board while T-Flow was never opened in a repository: there is nowhere to work. */
export function NoRepository() {
  return (
    <div className="tf-empty__lede">
      <h1 className="tf-empty__title">No repository yet.</h1>
      <p className="tf-empty__text">
        Every piece of work is done in a repository. Run <code>t-flow start</code> in a git
        repository, and it is on this board.
      </p>
    </div>
  );
}
