/* ──────────────────────────────────────────────────────────────
   Data access layer. One interface, two implementations:

   • SupabaseRepository — Postgres + RLS + Realtime (postgres_changes)
   • MockRepository     — in-memory, persisted to localStorage, with
                          cross-tab "realtime" over BroadcastChannel so
                          a client-portal tab updates live.

   The store (store/StudioStore.tsx) only ever talks to `Repository`.
   ────────────────────────────────────────────────────────────── */

import type { Collections, TableName } from '@/types';
import { supabase } from './supabase';
import { rowFromDb, rowToDb } from './case';
import { storage } from './storage';
import { createSeed } from './seed';

export const TABLES: TableName[] = [
  'members',
  'clients',
  'client_logs',
  'projects',
  'packages',
  'milestones',
  'tasks',
  'time_entries',
  'assets',
  'asset_versions',
  'comments',
];

export type ChangeEvent =
  | { table: TableName; type: 'upsert'; row: { id: string } & Record<string, unknown> }
  | { table: TableName; type: 'delete'; id: string };

export interface Repository {
  readonly mode: 'mock' | 'supabase';
  loadAll(): Promise<Collections>;
  upsert(table: TableName, row: { id: string }): Promise<void>;
  remove(table: TableName, id: string): Promise<void>;
  subscribe(onChange: (e: ChangeEvent) => void): () => void;
  /** Wipe & reseed demo data. */
  reset(): Promise<Collections>;
  /** Restore a full backup (JSON export). */
  replaceAll(data: Collections): Promise<Collections>;
}

const emptyCollections = (): Collections =>
  Object.fromEntries(TABLES.map((t) => [t, []])) as unknown as Collections;

/* ── Mock ────────────────────────────────────────────────────── */

const DB_KEY = 'db.v2';
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

class MockRepository implements Repository {
  readonly mode = 'mock' as const;
  private db: Collections = emptyCollections();
  private channel: BroadcastChannel | null = null;
  private tabId = Math.random().toString(36).slice(2);

  constructor() {
    try {
      this.channel = new BroadcastChannel('creativeflow');
    } catch {
      this.channel = null;
    }
  }

  async loadAll() {
    await sleep(550); // let skeleton loaders breathe — mimics network latency
    const saved = storage.get<Collections | null>(DB_KEY, null);
    this.db = saved ? { ...emptyCollections(), ...saved } : createSeed();
    if (!saved) this.persist();
    return structuredClone(this.db);
  }

  async upsert(table: TableName, row: { id: string }) {
    const list = this.db[table] as Array<{ id: string }>;
    const i = list.findIndex((r) => r.id === row.id);
    if (i >= 0) list[i] = row;
    else list.push(row);
    this.persist();
    this.broadcast({ table, type: 'upsert', row: row as { id: string } & Record<string, unknown> });
  }

  async remove(table: TableName, id: string) {
    (this.db as unknown as Record<TableName, Array<{ id: string }>>)[table] = (
      this.db[table] as Array<{ id: string }>
    ).filter((r) => r.id !== id);
    this.persist();
    this.broadcast({ table, type: 'delete', id });
  }

  subscribe(onChange: (e: ChangeEvent) => void) {
    if (!this.channel) return () => {};
    const handler = (msg: MessageEvent) => {
      const { from, event } = msg.data as { from: string; event: ChangeEvent };
      if (from === this.tabId) return;
      // keep this tab's copy in sync too
      const list = this.db[event.table] as Array<{ id: string }>;
      if (event.type === 'delete') {
        (this.db as unknown as Record<string, unknown>)[event.table] = list.filter((r) => r.id !== event.id);
      } else {
        const i = list.findIndex((r) => r.id === event.row.id);
        if (i >= 0) list[i] = event.row;
        else list.push(event.row);
      }
      onChange(event);
    };
    this.channel.addEventListener('message', handler);
    return () => this.channel?.removeEventListener('message', handler);
  }

  async reset() {
    this.db = createSeed();
    this.persist();
    return structuredClone(this.db);
  }

  async replaceAll(data: Collections) {
    this.db = { ...emptyCollections(), ...data };
    this.persist();
    return structuredClone(this.db);
  }

  private persist() {
    storage.set(DB_KEY, this.db);
  }

  private broadcast(event: ChangeEvent) {
    try {
      this.channel?.postMessage({ from: this.tabId, event });
    } catch {
      /* noop */
    }
  }
}

/* ── Supabase ────────────────────────────────────────────────── */

class SupabaseRepository implements Repository {
  readonly mode = 'supabase' as const;

  async loadAll() {
    const sb = supabase!;
    const results = await Promise.all(TABLES.map((t) => sb.from(t).select('*')));
    const out = emptyCollections() as unknown as Record<TableName, unknown[]>;
    results.forEach((res, i) => {
      if (res.error) throw new Error(`${TABLES[i]}: ${res.error.message}`);
      out[TABLES[i]] = (res.data ?? []).map((r) => rowFromDb(r));
    });
    return out as unknown as Collections;
  }

  async upsert(table: TableName, row: { id: string }) {
    const { error } = await supabase!.from(table).upsert(rowToDb(row));
    if (error) throw new Error(error.message);
  }

  async remove(table: TableName, id: string) {
    const { error } = await supabase!.from(table).delete().eq('id', id);
    if (error) throw new Error(error.message);
  }

  subscribe(onChange: (e: ChangeEvent) => void) {
    const sb = supabase!;
    const channel = sb
      .channel('creativeflow-realtime')
      .on('postgres_changes', { event: '*', schema: 'public' }, (payload) => {
        const table = payload.table as TableName;
        if (!TABLES.includes(table)) return;
        if (payload.eventType === 'DELETE') {
          const id = (payload.old as { id?: string }).id;
          if (id) onChange({ table, type: 'delete', id });
        } else {
          onChange({ table, type: 'upsert', row: rowFromDb(payload.new as Record<string, unknown>) });
        }
      })
      .subscribe();
    return () => {
      sb.removeChannel(channel);
    };
  }

  /** Inserts the demo dataset (upsert by id — safe to run twice). */
  async reset() {
    return this.replaceAll(createSeed());
  }

  /** Upserts every row of a backup, parents before children. */
  async replaceAll(seed: Collections) {
    for (const t of TABLES) {
      const rows = (seed[t] as object[]).map(rowToDb);
      if (rows.length) {
        const { error } = await supabase!.from(t).upsert(rows);
        if (error) throw new Error(`${t}: ${error.message}`);
      }
    }
    return this.loadAll();
  }
}

export const repository: Repository = supabase ? new SupabaseRepository() : new MockRepository();
