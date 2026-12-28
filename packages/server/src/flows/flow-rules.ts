import type { WrittenFlow } from './flows-document.js';
import { NEVER_GOES_BACK, stageIdOf } from './stage-ids.js';

/** A rule of a flow that was broken, and where in the flow. */
export interface BrokenRule {
  path: (string | number)[];
  message: string;
}

/**
 * The rules of a flow that its shape alone cannot state: every stage has an id of its own, and a
 * request for changes returns to a stage that exists, at or before the gate that asks.
 */
export class FlowRules {
  private readonly stageIds: string[];

  constructor(private readonly flow: WrittenFlow) {
    this.stageIds = flow.stages.map(stageIdOf);
  }

  /** Every rule this flow breaks. */
  broken(): BrokenRule[] {
    return [...this.repeatedStageIds(), ...this.flowReturn(), ...this.gateReturns()];
  }

  private repeatedStageIds(): BrokenRule[] {
    return this.stageIds.flatMap((id, index) =>
      this.stageIds.indexOf(id) < index
        ? [
            {
              path: ['stages', index, 'id'],
              message: `"${id}" is used twice: give each stage an id of its own`,
            },
          ]
        : [],
    );
  }

  private flowReturn(): BrokenRule[] {
    const target = this.flow.changes_return_to;
    if (target === undefined || this.exists(target)) return [];
    return [{ path: ['changes_return_to'], message: this.noSuchStage(target) }];
  }

  private gateReturns(): BrokenRule[] {
    return this.flow.stages.flatMap((stage, stageIndex) =>
      stage.steps.flatMap((step, stepIndex) => {
        if (step.by !== 'human') return [];
        const path = ['stages', stageIndex, 'steps', stepIndex, 'changes_return_to'];
        const own = step.changes_return_to;
        if (own !== undefined && !this.exists(own)) {
          return [{ path, message: this.noSuchStage(own) }];
        }
        const target = own ?? this.flow.changes_return_to;
        if (target === undefined || this.stageIds.indexOf(target) <= stageIndex) return [];
        return [
          {
            path,
            message: `"${target}" comes after this step: changes return to this stage or an earlier one`,
          },
        ];
      }),
    );
  }

  private exists(target: string): boolean {
    return target === NEVER_GOES_BACK || this.stageIds.includes(target);
  }

  private noSuchStage(target: string): string {
    return `there is no stage "${target}" in this flow`;
  }
}
