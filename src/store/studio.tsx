/* ──────────────────────────────────────────────────────────────
   Studio store: single source of truth for all collections.
   Every mutation is optimistic → persisted through the repository →
   echoed back by realtime (idempotent upsert by id).
   ────────────────────────────────────────────────────────────── */

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState, type ReactNode } from 'react';
import type {
  ActiveTimer,
  Collections,
  Comment,
  Milestone,
  MilestoneStatus,
  Row,
  Stage,
  TableName,
  Task,
  TimeEntry,
} from '@/types';
import { repository, TABLES, type ChangeEvent } from '@/lib/repository';
import { storage } from '@/lib/storage';
import { STAGE_BY_ID } from '@/lib/constants';
import { uid } from '@/lib/utils';
import { useToast } from './toast';
import { supabase } from '@/lib/supabase';

type Status = 'loading' | 'ready' | 'error';

interface State {
  status: Status;
  error: string | null;
  data: Collections;
}

type Action =
  | { type: 'loaded'; data: Collections }
  | { type: 'failed'; error: string }
  | { type: 'upsert'; table: TableName; row: { id: string } }
  | { type: 'delete'; table: TableName; id: string };

const empty = Object.fromEntries(TABLES.map((t) => [t, []])) as unknown as Collections;

function reducer(state: State, a: Action): State {
  switch (a.type) {
    case 'loaded':
      return { status: 'ready', error: null, data: a.data };
    case 'failed':
      return { ...state, status: 'error', error: a.error };
    case 'upsert': {
      const list = state.data[a.table] as Array<{ id: string }>;
      const i = list.findIndex((r) => r.id === a.row.id);
      const next = i >= 0 ? list.map((r, j) => (j === i ? { ...r, ...a.row } : r)) : [...list, a.row];
      return { ...state, data: { ...state.data, [a.table]: next } };
    }
    case 'delete': {
      const list = state.data[a.table] as Array<{ id: string }>;
      return { ...state, data: { ...state.data, [a.table]: list.filter((r) => r.id !== a.id) } };
    }
  }
}

interface StudioApi extends State {
  mode: 'mock' | 'supabase';
  /** Who is looking: studio staff, or a client login (Supabase Mode only). */
  viewer: { kind: 'studio' } | { kind: 'client'; clientId: string };
  me: string; // member id of the signed-in studio user
  setMe: (id: string) => void;
  studioName: string;
  setStudioName: (n: string) => void;

  upsert: <T extends TableName>(table: T, row: Row<T>) => void;
  remove: (table: TableName, id: string) => void;
  reload: () => void;
  resetDemo: () => Promise<void>;
  importData: (c: Collections) => Promise<void>;

  moveTask: (taskId: string, stage: Stage, beforeId?: string | null) => void;
  createTask: (t: Omit<Task, 'id' | 'createdAt' | 'position'>) => Task;
  updateTask: (id: string, patch: Partial<Task>) => void;
  deleteTask: (id: string) => void;

  addComment: (c: Omit<Comment, 'id' | 'createdAt' | 'resolved'>) => void;
  toggleResolved: (id: string) => void;

  timer: ActiveTimer | null;
  startTimer: (taskId: string) => void;
  stopTimer: (note?: string) => void;
  logTime: (e: Omit<TimeEntry, 'id'>) => void;

  setMilestoneStatus: (id: string, status: MilestoneStatus) => void;
}

const Ctx = createContext<StudioApi | null>(null);

export function StudioProvider({ children }: { children: ReactNode }) {
  const { toast } = useToast();
  const [state, dispatch] = useReducer(reducer, { status: 'loading', error: null, data: empty });
  const [me, setMeState] = useState(() => storage.get('me', 'm-ana'));
  const [studioName, setStudioNameState] = useState(() => storage.get('studioName', 'Atelier Nord'));
  const [timer, setTimer] = useState<ActiveTimer | null>(() => storage.get<ActiveTimer | null>('timer', null));
  const [nonce, setNonce] = useState(0);
  const [viewer, setViewer] = useState<StudioApi['viewer']>({ kind: 'studio' });

  /* resolve viewer role (RLS mirrors this server-side) */
  useEffect(() => {
    if (!supabase) return;
    supabase
      .from('client_users')
      .select('client_id')
      .maybeSingle()
      .then(({ data: row }) => {
        if (row?.client_id) setViewer({ kind: 'client', clientId: row.client_id as string });
      });
  }, []);

  /* load + realtime */
  useEffect(() => {
    let alive = true;
    repository
      .loadAll()
      .then((data) => alive && dispatch({ type: 'loaded', data }))
      .catch((e: Error) => alive && dispatch({ type: 'failed', error: e.message }));
    const off = repository.subscribe((e: ChangeEvent) => {
      if (e.type === 'delete') dispatch({ type: 'delete', table: e.table, id: e.id });
      else dispatch({ type: 'upsert', table: e.table, row: e.row });
    });
    return () => {
      alive = false;
      off();
    };
  }, [nonce]);

  const fail = useCallback((e: unknown) => toast('Sync failed', { tone: 'error', detail: String((e as Error)?.message ?? e) }), [toast]);

  const upsert = useCallback<StudioApi['upsert']>(
    (table, row) => {
      dispatch({ type: 'upsert', table, row });
      repository.upsert(table, row).catch(fail);
    },
    [fail],
  );

  const remove = useCallback<StudioApi['remove']>(
    (table, id) => {
      dispatch({ type: 'delete', table, id });
      repository.remove(table, id).catch(fail);
    },
    [fail],
  );

  const { data } = state;

  const moveTask = useCallback<StudioApi['moveTask']>(
    (taskId, stage, beforeId) => {
      const task = data.tasks.find((t) => t.id === taskId);
      if (!task) return;
      const column = data.tasks
        .filter((t) => t.stage === stage && t.id !== taskId)
        .sort((a, b) => a.position - b.position);
      const idx = beforeId ? column.findIndex((t) => t.id === beforeId) : -1;
      const before = idx >= 0 ? column[idx] : null;
      const prev = idx > 0 ? column[idx - 1] : idx === -1 ? column[column.length - 1] : null;
      // fractional positions avoid rewriting the whole column
      const position = before
        ? prev
          ? (prev.position + before.position) / 2
          : before.position - 1
        : (prev?.position ?? 0) + 1;
      if (task.stage === stage && task.position === position) return;
      upsert('tasks', { ...task, stage, position });
      if (task.stage !== stage) {
        toast(`Moved to ${STAGE_BY_ID[stage].label}`, {
          tone: stage === 'approved' ? 'success' : 'default',
          detail: task.title,
          action: { label: 'Undo', run: () => upsert('tasks', task) },
        });
      }
    },
    [data.tasks, upsert, toast],
  );

  const createTask = useCallback<StudioApi['createTask']>(
    (t) => {
      const maxPos = Math.max(0, ...data.tasks.filter((x) => x.stage === t.stage).map((x) => x.position));
      const task: Task = { ...t, id: uid(), createdAt: new Date().toISOString(), position: maxPos + 1 };
      upsert('tasks', task);
      toast('Task created', { tone: 'success', detail: task.title });
      return task;
    },
    [data.tasks, upsert, toast],
  );

  const updateTask = useCallback<StudioApi['updateTask']>(
    (id, patch) => {
      const task = data.tasks.find((t) => t.id === id);
      if (task) upsert('tasks', { ...task, ...patch });
    },
    [data.tasks, upsert],
  );

  const deleteTask = useCallback(
    (id: string) => {
      const task = data.tasks.find((t) => t.id === id);
      if (!task) return;
      remove('tasks', id);
      toast('Task deleted', { detail: task.title, action: { label: 'Undo', run: () => upsert('tasks', task) } });
    },
    [data.tasks, remove, upsert, toast],
  );

  const addComment = useCallback<StudioApi['addComment']>(
    (c) => upsert('comments', { ...c, id: uid(), resolved: false, createdAt: new Date().toISOString() }),
    [upsert],
  );

  const toggleResolved = useCallback(
    (id: string) => {
      const c = data.comments.find((x) => x.id === id);
      if (c) upsert('comments', { ...c, resolved: !c.resolved });
    },
    [data.comments, upsert],
  );

  const logTime = useCallback<StudioApi['logTime']>(
    (e) => {
      upsert('time_entries', { ...e, id: uid() });
    },
    [upsert],
  );

  const stopTimer = useCallback(
    (note = '') => {
      if (!timer) return;
      const minutes = Math.max(1, Math.round((Date.now() - timer.startedAt) / 60000));
      logTime({
        taskId: timer.taskId,
        memberId: timer.memberId,
        startedAt: new Date(timer.startedAt).toISOString(),
        minutes,
        note,
        billable: true,
        source: 'timer',
      });
      setTimer(null);
      storage.set('timer', null);
      const task = data.tasks.find((t) => t.id === timer.taskId);
      toast(`Logged ${minutes}m`, { tone: 'success', detail: task?.title });
    },
    [timer, logTime, data.tasks, toast],
  );

  const startTimer = useCallback(
    (taskId: string) => {
      if (timer) stopTimer();
      const t: ActiveTimer = { taskId, memberId: me, startedAt: Date.now() };
      setTimer(t);
      storage.set('timer', t);
      const task = data.tasks.find((x) => x.id === taskId);
      toast('Timer started', { detail: task?.title });
    },
    [timer, stopTimer, me, data.tasks, toast],
  );

  const setMilestoneStatus = useCallback(
    (id: string, status: MilestoneStatus) => {
      const m = data.milestones.find((x) => x.id === id);
      if (!m) return;
      const next: Milestone = { ...m, status, paidAt: status === 'paid' ? new Date().toISOString() : null };
      upsert('milestones', next);
      if (status === 'paid') toast('Invoice marked as paid', { tone: 'success', detail: m.label });
    },
    [data.milestones, upsert, toast],
  );

  const resetDemo = useCallback(async () => {
    try {
      const fresh = await repository.reset();
      dispatch({ type: 'loaded', data: fresh });
      toast('Demo data restored', { tone: 'success' });
    } catch (e) {
      fail(e);
    }
  }, [toast, fail]);

  const importData = useCallback(
    async (c: Collections) => {
      try {
        const fresh = await repository.replaceAll(c);
        dispatch({ type: 'loaded', data: fresh });
        toast('Backup restored', { tone: 'success' });
      } catch (e) {
        fail(e);
      }
    },
    [toast, fail],
  );

  const value = useMemo<StudioApi>(
    () => ({
      ...state,
      mode: repository.mode,
      viewer,
      me,
      setMe: (id) => {
        setMeState(id);
        storage.set('me', id);
      },
      studioName,
      setStudioName: (n) => {
        setStudioNameState(n);
        storage.set('studioName', n);
      },
      upsert,
      remove,
      reload: () => setNonce((n) => n + 1),
      resetDemo,
      importData,
      moveTask,
      createTask,
      updateTask,
      deleteTask,
      addComment,
      toggleResolved,
      timer,
      startTimer,
      stopTimer,
      logTime,
      setMilestoneStatus,
    }),
    [state, viewer, me, studioName, upsert, remove, resetDemo, importData, moveTask, createTask, updateTask, deleteTask, addComment, toggleResolved, timer, startTimer, stopTimer, logTime, setMilestoneStatus],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useStudio = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error('useStudio outside StudioProvider');
  return c;
};
