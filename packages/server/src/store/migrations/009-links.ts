import type { Migration } from './migration.js';

/**
 * Work has any number of links, where it had room for one GitHub issue and one pull request. An issue
 * it came from is the first of them, and the link it started from. A flow that took an issue takes a
 * link. How a pull request stood when it was handed over is forgotten: nobody looked again.
 *
 * What was kept could be any text: it may have come with a board that a stranger wrote. Nobody could
 * be shown any work if one row could not be read, so what is no web address becomes no link, and work
 * from such an issue is work that was described. What is no JSON at all is passed over here, and
 * refused where the row is read.
 *
 * It asks nothing of the tables that came with the one board, so that it can be applied to a board
 * which a repository kept itself.
 */
export const links: Migration = {
  id: 9,
  name: 'links',
  sql: `
    ALTER TABLE work ADD COLUMN links TEXT NOT NULL DEFAULT '[]';

    WITH ${linksIn('source', { page: 'issues', kind: 'ticket', prefix: '#' })}
    UPDATE work SET links = json_array(json(link)) FROM link WHERE link.id = work.id;

    UPDATE work SET source = CASE json_array_length(links)
      WHEN 0 THEN json_object('kind', 'described')
      ELSE json_object('kind', 'link', 'url', json_extract(links, '$[0].url'))
    END WHERE CASE WHEN json_valid(source) THEN json_extract(source, '$.kind') END = 'issue';

    WITH ${linksIn('pull_request', { page: 'pull', kind: 'change', prefix: 'PR #' })}
    UPDATE work SET links = json_insert(links, '$[#]', json(link)) FROM link WHERE link.id = work.id;

    UPDATE work SET flow = json_set(flow, '$.input', 'link')
      WHERE CASE WHEN json_valid(flow) THEN json_extract(flow, '$.input') END = 'issue';

    ALTER TABLE work DROP COLUMN pull_request;
  `,
};

/**
 * The links that a column of the work names by a number and an address, as a table `link (id, link)`.
 * One to such a page of GitHub is made the plain link to it, whichever part of it was linked. One to
 * anywhere else is a page.
 */
function linksIn(
  column: 'source' | 'pull_request',
  { page, kind, prefix }: { page: string; kind: string; prefix: string },
): string {
  return `
    kept AS (
      SELECT id, json_extract(${column}, '$.url') AS url, json_extract(${column}, '$.number') AS number
      FROM work
      WHERE CASE WHEN json_valid(${column}) THEN
        json_type(${column}, '$.url') = 'text' AND json_type(${column}, '$.number') = 'integer'
      END
    ),
    placed AS (
      SELECT *, instr(url, '/${page}/' || number) AS at, length('/${page}/' || number) AS long
      FROM kept
      WHERE (url GLOB 'https://[^/]*' OR url GLOB 'http://[^/]*') AND url NOT GLOB '*[^!-~]*'
    ),
    known AS (
      SELECT *, url GLOB 'https://github.com/*' AND at > 0
        AND substr(url, at + long, 1) IN ('', '/', '?', '#') AS on_github
      FROM placed
    ),
    link AS (
      SELECT id, json_object(
        'url', CASE WHEN on_github THEN substr(url, 1, at + long - 1) ELSE url END,
        'kind', CASE WHEN on_github THEN '${kind}' ELSE 'page' END,
        'site', CASE WHEN on_github THEN 'github' END,
        'name', '${prefix}' || number
      ) AS link
      FROM known
    )`;
}
