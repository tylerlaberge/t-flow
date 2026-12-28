import { z } from 'zod';

/** What `gh issue view --json number,title,body,state,url,labels,comments` prints. */
export const IssueOutput = z.object({
  number: z.number().int(),
  title: z.string(),
  body: z.string().nullish(),
  state: z.string(),
  url: z.string(),
  labels: z.array(z.object({ name: z.string() })).default([]),
  comments: z.array(z.unknown()).default([]),
});

/** What `gh pr view --json number,url,state,isDraft` prints. */
export const PullRequestOutput = z.object({
  number: z.number().int(),
  url: z.string(),
  state: z.enum(['OPEN', 'MERGED', 'CLOSED']),
  isDraft: z.boolean().default(false),
});
