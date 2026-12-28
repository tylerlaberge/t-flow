import type { Models } from '@t-flow/contract';

/** The models puppets know, listed as Claude Code would: the newest of each kind has a short name. */
export const PUPPET_MODELS: Models = {
  default: 'claude-opus-5-6',
  models: [
    model('claude-opus-5-6', 'opus', 'Opus 5.6', 'For complex work and everyday tasks'),
    model('claude-sonnet-5-6', 'sonnet', 'Sonnet 5.6', 'Most efficient for simpler tasks'),
    model('claude-haiku-5-5', 'haiku', 'Haiku 5.5', 'Fastest for quick answers'),
    model('claude-opus-5-5', null, 'Opus 5.5', 'For complex work and everyday tasks'),
  ],
};

function model(id: string, alias: string | null, name: string, description: string) {
  return { id, alias, name, description };
}
