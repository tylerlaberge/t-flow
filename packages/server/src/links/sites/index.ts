import type { LinkSite } from '@t-flow/contract';
import { github } from './github.js';
import { gitlab } from './gitlab.js';
import { jira } from './jira.js';
import type { Site } from './site.js';

const BY_ID: Record<LinkSite, Site> = { github, gitlab, jira };

/** Every site that T-Flow knows the links of. */
export const SITES: readonly Site[] = Object.values(BY_ID);
