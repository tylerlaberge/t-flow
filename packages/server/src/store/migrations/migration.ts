/** One numbered change to the database's tables, applied once and never edited after. */
export interface Migration {
  id: number;
  name: string;
  sql: string;
}
