import { mkdir, readdir, readFile } from 'node:fs/promises';
import { getAllCards } from '@duangjai/core';

export type Row = Record<string, unknown>;
export interface Query { query<T extends Row = Row>(sql: string, params?: unknown[]): Promise<T[]> }
export interface Database extends Query {
  /** Runs several statements without parameters. */
  exec(sql: string): Promise<void>;
  transaction<T>(work: (tx: Query & { exec(sql: string): Promise<void> }) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

async function connectPostgres(url: string): Promise<Database> {
  const { default: pg } = await import('pg');
  const pool = new pg.Pool({ connectionString: url, max: 10 });
  pool.on('error', (error) => console.error('Idle PostgreSQL connection failed:', error.message));
  const wrap = (c: { query(sql: string, params?: unknown[]): Promise<{ rows: Row[] }> }) => ({
    query: async <T extends Row>(sql: string, params?: unknown[]) => (await c.query(sql, params)).rows as T[],
    exec: async (sql: string) => { await c.query(sql); },
  });
  return {
    ...wrap(pool),
    async transaction(work) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const result = await work(wrap(client));
        await client.query('COMMIT');
        return result;
      } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        throw error;
      } finally {
        client.release();
      }
    },
    close: () => pool.end(),
  };
}

async function connectEmbedded(directory: string): Promise<Database> {
  const { PGlite } = await import('@electric-sql/pglite');
  if (!directory.startsWith('memory:')) await mkdir(directory, { recursive: true });
  const db = await PGlite.create(directory);
  type Runner = { query<T>(sql: string, params?: unknown[]): Promise<{ rows: T[] }>; exec(sql: string): Promise<unknown> };
  const wrap = (c: Runner) => ({
    query: async <T extends Row>(sql: string, params?: unknown[]) => (await c.query<T>(sql, params)).rows,
    exec: async (sql: string) => { await c.exec(sql); },
  });
  return { ...wrap(db), transaction: (work) => db.transaction((tx) => work(wrap(tx))) as ReturnType<typeof work>, close: () => db.close() };
}

async function migrate(db: Database) {
  const directory = new URL('../migrations/', import.meta.url);
  const files = (await readdir(directory)).filter((f) => f.endsWith('.sql')).sort();
  await db.transaction(async (tx) => {
    // Two servers starting together must not both migrate
    await tx.query('SELECT pg_advisory_xact_lock(784512)');
    await tx.exec('CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');
    const done = new Set((await tx.query<{ name: string }>('SELECT name FROM schema_migrations')).map((r) => r.name));
    for (const file of files.filter((f) => !done.has(f))) {
      await tx.exec(await readFile(new URL(file, directory), 'utf8'));
      await tx.query('INSERT INTO schema_migrations (name) VALUES ($1)', [file]);
    }
    const cards = getAllCards().map(({ id, slug, name, name_th, arcana, suit, rank }) => ({ id, slug, name, name_th, arcana, suit, rank }));
    await tx.query(
      `INSERT INTO tarot_cards SELECT * FROM jsonb_to_recordset($1::jsonb) AS c(id text, slug text, name text, name_th text, arcana text, suit text, rank smallint)
       ON CONFLICT (id) DO UPDATE SET slug = excluded.slug, name = excluded.name, name_th = excluded.name_th`, [JSON.stringify(cards)]);
  });
}

/** `DATABASE_URL` selects a PostgreSQL server; otherwise PGlite runs PostgreSQL in-process. */
export async function openDatabase({ url, directory }: { url?: string | undefined; directory: string }): Promise<Database> {
  const db = url ? await connectPostgres(url) : await connectEmbedded(directory);
  await migrate(db);
  return db;
}
