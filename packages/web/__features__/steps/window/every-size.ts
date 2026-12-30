import type { WindowSize } from '@t-flow/testing/features/shared-browser';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import type { TFlowApp } from '@t-flow/testing/ui/t-flow-app';
import { resize } from './widths';

/** The sizes of the window that a scenario is about, which the app is given one after the other. */
export class EverySize {
  private sizes: WindowSize[] = [];

  constructor(private readonly world: TFlowWorld) {}

  /** Each of the widths at each of the heights. */
  are(widths: number[], heights: number[]): void {
    this.sizes = heights.flatMap((height) => widths.map((width) => ({ width, height })));
  }

  /** What `look` finds amiss at any of them, each with the size of the window: `390 × 480: …`. */
  async amiss(look: (app: TFlowApp) => Promise<string[]>): Promise<string[]> {
    if (this.sizes.length === 0) throw new Error('No step before this one says which sizes.');
    const app = await this.world.app();
    const all: string[] = [];
    for (const size of this.sizes) {
      await resize(app.page, size);
      const found = await look(app);
      all.push(...found.map((one) => `${size.width} × ${size.height}: ${one}`));
    }
    return all;
  }
}
