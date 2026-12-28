/**
 * No agent runs in the repository of this work now, which is no fault of the work: what its agent was
 * to be told is kept, and the work is taken up with it once agents run there again.
 */
export class NotNow extends Error {
  constructor(repository: string) {
    super(`No agent runs in ${repository} now.`);
    this.name = 'NotNow';
  }
}
