/**
 * No agent runs in the repository of this work now, which is no fault of the work: what its agent was
 * to be told is dropped, and the work is taken up once agents run there again.
 */
export class NotNow extends Error {
  constructor(repository: string) {
    super(`No agent runs in ${repository} now.`);
    this.name = 'NotNow';
  }
}
