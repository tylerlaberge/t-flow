import type { Model } from '@t-flow/contract';

/** A model as Claude Code lists it: under a short name, or under its id. */
export interface OfferedModel {
  /** What Claude Code is told to use it: `opus`, or `claude-opus-5-5`. */
  value: string;
  /** The exact model that comes to now. */
  resolvedModel?: string | undefined;
  displayName: string;
  description: string;
}

/** How Claude Code lists what it uses when it is told nothing. It is not a model of its own. */
const DEFAULT = 'default';

/** The models Claude Code offers an account, each listed once, under the id that always means it. */
export class ModelList {
  constructor(private readonly offered: readonly OfferedModel[]) {}

  get models(): Model[] {
    const byId = new Map<string, Model>();
    for (const offered of this.offered) {
      const { value, displayName: name, description } = offered;
      const id = this.idOf(offered);
      if (value === DEFAULT || byId.has(id)) continue;
      byId.set(id, { id, alias: value === id ? null : value, name, description });
    }
    return [...byId.values()];
  }

  /**
   * The model Claude Code uses when it is told none: the one its own settings name, or else the
   * account's. `null`: neither is known.
   */
  defaultFor(inSettings: string | null): string | null {
    const named = this.offered.find(
      (model) => model.value === (inSettings ?? DEFAULT) || model.resolvedModel === inSettings,
    );
    return named ? this.idOf(named) : inSettings;
  }

  private idOf(model: OfferedModel): string {
    return model.resolvedModel ?? model.value;
  }
}
