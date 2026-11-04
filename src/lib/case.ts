/* camelCase (TypeScript) ⇄ snake_case (Postgres) for flat rows.
   Nested jsonb values (e.g. package.items) are passed through untouched. */

const toSnake = (k: string) => k.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase());
const toCamel = (k: string) => k.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase());

export const rowToDb = (row: object): Record<string, unknown> =>
  Object.fromEntries(Object.entries(row).map(([k, v]) => [toSnake(k), v]));

export const rowFromDb = <T>(row: Record<string, unknown>): T =>
  Object.fromEntries(Object.entries(row).map(([k, v]) => [toCamel(k), v])) as T;
