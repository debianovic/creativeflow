import { useState } from 'react';
import { Database, Download, LogOut, RefreshCw, Upload } from 'lucide-react';
import type { Collections } from '@/types';
import { TABLES } from '@/lib/repository';
import { useToast } from '@/store/toast';
import { useStudio } from '@/store/studio';
import { useUi } from '@/store/ui';
import { supabase } from '@/lib/supabase';
import { ROLE_LABEL } from '@/lib/constants';
import { Avatar, Button, Kbd, Label, PageHeader, Panel, Segmented } from '@/components/ui';
import { isMac } from '@/hooks/useHotkeys';

export default function Settings() {
  const { studioName, setStudioName, me, setMe, data, mode, resetDemo, upsert, importData } = useStudio();
  const { toast } = useToast();

  const exportBackup = () => {
    const blob = new Blob([JSON.stringify({ app: 'creativeflow', version: 2, exportedAt: new Date().toISOString(), data }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `creativeflow-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('Backup downloaded', { tone: 'success' });
  };

  const importBackup = async (file: File) => {
    try {
      const json = JSON.parse(await file.text());
      const payload = (json.data ?? json) as Collections;
      if (!TABLES.every((t) => Array.isArray(payload[t]))) throw new Error('This file is not a CreativeFlow backup.');
      await importData(payload);
    } catch (e) {
      toast('Import failed', { tone: 'error', detail: (e as Error).message });
    }
  };
  const { theme, toggleTheme } = useUi();
  const [name, setName] = useState(studioName);
  const [confirm, setConfirm] = useState(false);

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader index="Settings" title="Studio settings" />

      <Panel title="Studio" bodyClass="grid gap-4 p-5 sm:grid-cols-2">
        <div>
          <Label>Studio name</Label>
          <input className="field" value={name} onChange={(e) => setName(e.target.value)} onBlur={() => name.trim() && setStudioName(name.trim())} />
          <p className="mt-1 text-[11.5px] text-neutral-500">Shown in the sidebar and on client portals.</p>
        </div>
        <div>
          <Label>Signed in as</Label>
          <select className="field" value={me} onChange={(e) => setMe(e.target.value)}>
            {data.members.map((m) => <option key={m.id} value={m.id}>{m.name} — {ROLE_LABEL[m.role]}</option>)}
          </select>
          <p className="mt-1 text-[11.5px] text-neutral-500">Timers and comments are attributed to this member.</p>
        </div>
        <div>
          <Label>Appearance</Label>
          <Segmented value={theme} onChange={(v) => v !== theme && toggleTheme()} options={[{ value: 'dark', label: 'Dark' }, { value: 'light', label: 'Light' }]} className="[&_span]:!inline" />
        </div>
      </Panel>

      <Panel title="Team & rates">
        <table className="w-full text-[13px]">
          <thead>
            <tr className="border-line border-b">
              <th className="eyebrow h-9 px-4 text-left font-medium">Member</th>
              <th className="eyebrow h-9 px-3 text-left font-medium">Role</th>
              <th className="eyebrow h-9 px-3 text-right font-medium">Rate / h</th>
              <th className="eyebrow h-9 px-4 text-right font-medium">Capacity / wk</th>
            </tr>
          </thead>
          <tbody>
            {data.members.map((m) => (
              <tr key={m.id} className="border-line border-b last:border-b-0">
                <td className="h-11 px-4"><span className="flex items-center gap-2"><Avatar member={m} size="xs" />{m.name}</span></td>
                <td className="px-3 text-neutral-500">{ROLE_LABEL[m.role]}</td>
                <td className="px-3 text-right">
                  <input className="num w-16 border-b border-dashed border-neutral-300 bg-transparent text-right outline-none focus:border-accent dark:border-neutral-700" defaultValue={m.hourlyRate} onBlur={(e) => upsert('members', { ...m, hourlyRate: Number(e.target.value) || 0 })} />
                </td>
                <td className="px-4 text-right">
                  <input className="num w-12 border-b border-dashed border-neutral-300 bg-transparent text-right outline-none focus:border-accent dark:border-neutral-700" defaultValue={m.weeklyCapacity} onBlur={(e) => upsert('members', { ...m, weeklyCapacity: Number(e.target.value) || 0 })} />h
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="Data source" bodyClass="p-5 space-y-4">
        <div className="flex items-start gap-3">
          <Database className="mt-0.5 size-4 text-neutral-400" />
          <div className="flex-1 text-[13px]">
            {mode === 'supabase' ? (
              <p><b>Supabase</b> — Postgres with row-level security and realtime sync across every open tab and client portal.</p>
            ) : (
              <>
                <p><b>Local mode</b> — everything is saved in this browser and synced live between tabs. Export a backup to move data to another device. To go multi-user, add these to <code className="font-mono text-[12px]">.env.local</code> and run the migration in <code className="font-mono text-[12px]">supabase/migrations</code>:</p>
                <pre className="border-line mt-2 overflow-x-auto border bg-neutral-50 p-3 font-mono text-[12px] dark:bg-neutral-950">VITE_SUPABASE_URL=https://xyz.supabase.co{'\n'}VITE_SUPABASE_ANON_KEY=eyJhbGciOi…</pre>
              </>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {confirm ? (
            <>
              <Button variant="danger" icon={RefreshCw} onClick={() => { resetDemo(); setConfirm(false); }}>
                {mode === 'mock' ? 'Yes — discard my changes' : 'Yes — upsert demo rows'}
              </Button>
              <Button variant="ghost" onClick={() => setConfirm(false)}>Cancel</Button>
            </>
          ) : (
            <Button icon={RefreshCw} onClick={() => setConfirm(true)}>{mode === 'mock' ? 'Reset demo data' : 'Seed demo data'}</Button>
          )}
          <Button icon={Download} onClick={exportBackup}>Export backup</Button>
          <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-line bg-card px-4 text-[13.5px] font-semibold hover:bg-card-2">
            <Upload className="size-4" /> Import backup
            <input type="file" accept="application/json,.json" className="sr-only" onChange={(e) => e.target.files?.[0] && importBackup(e.target.files[0])} />
          </label>
          {supabase && <Button icon={LogOut} variant="ghost" onClick={() => supabase!.auth.signOut()}>Sign out</Button>}
        </div>
      </Panel>

      <Panel title="Keyboard" bodyClass="grid gap-2 p-5 sm:grid-cols-2">
        {[
          [[isMac ? '⌘' : 'Ctrl', 'K'], 'Command palette'],
          [['C'], 'New task'],
          [['['], 'Collapse sidebar'],
          [['Space'], 'Play / pause in review'],
          [['J', 'L'], '±1s in review (⇧ for 5s)'],
          [[isMac ? '⌘' : 'Ctrl', '↵'], 'Post comment'],
        ].map(([keys, label]) => (
          <p key={label as string} className="flex items-center gap-2 text-[13px]">
            <span className="flex w-24 gap-1">{(keys as string[]).map((k) => <Kbd key={k}>{k}</Kbd>)}</span>
            <span className="text-neutral-600 dark:text-neutral-400">{label}</span>
          </p>
        ))}
      </Panel>
    </div>
  );
}
