/* Demo dataset. Dates are generated relative to "today" so the calendar,
   overdue states and revenue run-rate always look alive. */

import type {
  Asset,
  AssetVersion,
  Client,
  ClientLog,
  Collections,
  Comment,
  Member,
  Milestone,
  Package,
  Project,
  Stage,
  Service,
  Priority,
  Task,
  TimeEntry,
} from '@/types';
import { addDays, toISODate } from './utils';

export const VIDEO_DEMO = 'demo-cut.mp4';

export function createSeed(): Collections {
  const now = new Date();
  const d = (n: number) => toISODate(addDays(now, n));
  const ts = (n: number, h = 10) => {
    const x = addDays(now, n);
    x.setHours(h, (n * 7 + 13) % 60, 0, 0);
    return x.toISOString();
  };

  const members: Member[] = [
    { id: 'm-ana', name: 'Ana Lindqvist', role: 'owner', initials: 'AL', hourlyRate: 120, weeklyCapacity: 32 },
    { id: 'm-kai', name: 'Kai Moreno', role: 'editor', initials: 'KM', hourlyRate: 85, weeklyCapacity: 40 },
    { id: 'm-ivy', name: 'Ivy Chen', role: 'motion', initials: 'IC', hourlyRate: 95, weeklyCapacity: 40 },
    { id: 'm-tom', name: 'Tomás Ruiz', role: 'designer', initials: 'TR', hourlyRate: 80, weeklyCapacity: 40 },
    { id: 'm-noa', name: 'Noa Haddad', role: 'producer', initials: 'NH', hourlyRate: 70, weeklyCapacity: 24 },
  ];

  const clients: Client[] = [
    { id: 'c-nordic', name: 'Freya Olsen', company: 'Nordic Apparel', email: 'freya@nordic-apparel.co', phone: '+46 70 123 45 67', status: 'active', accent: '#6366f1', createdAt: ts(-240) },
    { id: 'c-halcyon', name: 'Marcus Webb', company: 'Halcyon Coffee', email: 'marcus@halcyon.coffee', phone: '+44 20 7946 0123', status: 'active', accent: '#f59e0b', createdAt: ts(-180) },
    { id: 'c-vanta', name: 'Leila Farouk', company: 'Vanta Audio', email: 'leila@vanta.audio', phone: '+1 415 555 0142', status: 'active', accent: '#22d3ee', createdAt: ts(-120) },
    { id: 'c-meridian', name: 'Dr. Sam Patel', company: 'Meridian Health', email: 'sam.patel@meridian.health', phone: '+1 212 555 0199', status: 'active', accent: '#f43f5e', createdAt: ts(-75) },
    { id: 'c-kite', name: 'Jonah Reyes', company: 'Kite Labs', email: 'jonah@kitelabs.io', phone: '+1 646 555 0110', status: 'lead', accent: '#a78bfa', createdAt: ts(-9) },
    { id: 'c-orbit', name: 'Elena Rossi', company: 'Orbit Records', email: 'elena@orbit.fm', phone: '+39 02 555 0101', status: 'archived', accent: '#a3a3a3', createdAt: ts(-400) },
  ];

  const client_logs: ClientLog[] = [
    { id: 'l1', clientId: 'c-nordic', channel: 'meeting', summary: 'SS27 launch film kick-off. Agreed on 3 cutdowns (30s, 15s, 6s).', createdAt: ts(-21) },
    { id: 'l2', clientId: 'c-nordic', channel: 'email', summary: 'Received product photography + brand fonts via WeTransfer.', createdAt: ts(-18) },
    { id: 'l3', clientId: 'c-nordic', channel: 'slack', summary: 'Freya flagged the grade at 00:14 feels too warm — will review v1.1.', createdAt: ts(-1, 16) },
    { id: 'l4', clientId: 'c-halcyon', channel: 'call', summary: 'Rebrand scope call. Wants packaging + 10 social reels bundle.', createdAt: ts(-40) },
    { id: 'l5', clientId: 'c-halcyon', channel: 'email', summary: 'Deposit invoice #1043 paid.', createdAt: ts(-33) },
    { id: 'l6', clientId: 'c-vanta', channel: 'whatsapp', summary: 'Sent 3D turntable previews for the H1 headphones.', createdAt: ts(-4) },
    { id: 'l7', clientId: 'c-meridian', channel: 'meeting', summary: 'Explainer animation script approved by compliance.', createdAt: ts(-12) },
    { id: 'l8', clientId: 'c-kite', channel: 'email', summary: 'Inbound lead — app launch motion package. Proposal due Friday.', createdAt: ts(-2) },
    { id: 'l9', clientId: 'c-orbit', channel: 'email', summary: 'Album artwork campaign wrapped. Final balance received.', createdAt: ts(-150) },
  ];

  const packages: Package[] = [
    {
      id: 'pk-nordic', clientId: 'c-nordic', name: 'SS27 Launch — Film + 6 Social Cutdowns', price: 18500, currency: 'USD', createdAt: ts(-21),
      items: [ { label: 'Hero launch film (60s)', qty: 1, done: 0 }, { label: 'Social cutdowns', qty: 6, done: 2 }, { label: 'Key visual poster', qty: 1, done: 0 } ],
    },
    {
      id: 'pk-halcyon', clientId: 'c-halcyon', name: 'Full Brand Identity + 10 Social Reels', price: 24000, currency: 'USD', createdAt: ts(-40),
      items: [ { label: 'Logo system & guidelines', qty: 1, done: 1 }, { label: 'Packaging dielines', qty: 3, done: 1 }, { label: 'Social reels', qty: 10, done: 4 } ],
    },
    {
      id: 'pk-vanta', clientId: 'c-vanta', name: 'H1 Product Launch — 3D + Motion', price: 14200, currency: 'USD', createdAt: ts(-60),
      items: [ { label: '3D product renders', qty: 8, done: 8 }, { label: 'Turntable animation', qty: 2, done: 1 }, { label: 'Launch motion spot', qty: 1, done: 0 } ],
    },
    {
      id: 'pk-meridian', clientId: 'c-meridian', name: 'Patient Explainer Series (3 eps)', price: 9600, currency: 'USD', createdAt: ts(-75),
      items: [ { label: 'Explainer episodes', qty: 3, done: 1 }, { label: 'Illustration kit', qty: 1, done: 1 } ],
    },
    {
      id: 'pk-orbit', clientId: 'c-orbit', name: 'Album Campaign Artwork', price: 7800, currency: 'USD', createdAt: ts(-200),
      items: [ { label: 'Album cover', qty: 1, done: 1 }, { label: 'Social assets', qty: 12, done: 12 } ],
    },
  ];

  const ms = (id: string, packageId: string, position: number, label: string, percent: number, status: Milestone['status'], due: number, paid: number | null): Milestone => ({
    id, packageId, position, label, percent, status, dueDate: d(due), paidAt: paid == null ? null : ts(paid),
  });

  const milestones: Milestone[] = [
    ms('ms1', 'pk-nordic', 0, 'Deposit', 40, 'paid', -20, -19),
    ms('ms2', 'pk-nordic', 1, 'Rough cut approval', 30, 'due', 3, null),
    ms('ms3', 'pk-nordic', 2, 'Final balance', 30, 'pending', 24, null),
    ms('ms4', 'pk-halcyon', 0, 'Deposit', 50, 'paid', -38, -33),
    ms('ms5', 'pk-halcyon', 1, 'Identity sign-off', 25, 'paid', -3, 0),
    ms('ms6', 'pk-halcyon', 2, 'Final balance', 25, 'pending', 30, null),
    ms('ms7', 'pk-vanta', 0, 'Deposit', 50, 'paid', -58, -57),
    ms('ms8', 'pk-vanta', 1, 'Final balance', 50, 'due', -2, null),
    ms('ms9', 'pk-meridian', 0, 'Deposit', 30, 'paid', -74, -72),
    ms('ms10', 'pk-meridian', 1, 'Episode 1 delivered', 35, 'paid', -30, -27),
    ms('ms11', 'pk-meridian', 2, 'Final balance', 35, 'pending', 40, null),
    ms('ms12', 'pk-orbit', 0, 'Deposit', 50, 'paid', -200, -198),
    ms('ms13', 'pk-orbit', 1, 'Final balance', 50, 'paid', -152, -150),
  ];

  const projects: Project[] = [
    { id: 'p-nordic', clientId: 'c-nordic', packageId: 'pk-nordic', code: 'NRD-027', name: 'SS27 Launch Campaign', status: 'active', startDate: d(-21), dueDate: d(24), createdAt: ts(-21) },
    { id: 'p-halcyon', clientId: 'c-halcyon', packageId: 'pk-halcyon', code: 'HLC-014', name: 'Halcyon Rebrand', status: 'active', startDate: d(-40), dueDate: d(30), createdAt: ts(-40) },
    { id: 'p-vanta', clientId: 'c-vanta', packageId: 'pk-vanta', code: 'VNT-008', name: 'H1 Headphones Launch', status: 'active', startDate: d(-60), dueDate: d(6), createdAt: ts(-60) },
    { id: 'p-meridian', clientId: 'c-meridian', packageId: 'pk-meridian', code: 'MRD-003', name: 'Patient Explainer Series', status: 'active', startDate: d(-75), dueDate: d(40), createdAt: ts(-75) },
    { id: 'p-orbit', clientId: 'c-orbit', packageId: 'pk-orbit', code: 'ORB-021', name: 'Album Campaign', status: 'delivered', startDate: d(-200), dueDate: d(-150), createdAt: ts(-200) },
  ];

  type T = [string, string, string, Stage, Service, Priority, string | null, number, number, number, string?];
  // id, project, title, stage, service, priority, assignee, startOffset, dueOffset, estimateH, description
  const raw: T[] = [
    ['t1', 'p-nordic', 'Moodboard & reference pull', 'approved', 'branding', 'normal', 'm-ana', -21, -17, 6, 'Collect references for texture, palette and pacing.'],
    ['t2', 'p-nordic', 'Hero film — rough cut', 'review', 'video', 'urgent', 'm-kai', -12, 1, 18, 'Assemble 60s hero cut from day-1 rushes. Client review on v1.1.'],
    ['t3', 'p-nordic', 'Colour grade — hero film', 'grading', 'video', 'urgent', 'm-kai', -3, 4, 10, 'Match the cool Nordic palette. Fix warm shift at 00:14.'],
    ['t4', 'p-nordic', 'Sound design & mix', 'grading', 'video', 'normal', 'm-ivy', -2, 6, 8],
    ['t5', 'p-nordic', 'Key visual poster A1', 'review', 'graphic', 'normal', 'm-tom', -8, 2, 9, 'Poster for retail windows. Uses the SS27 circle device.'],
    ['t6', 'p-nordic', 'Social cutdowns 15s / 6s', 'production', 'motion', 'normal', 'm-ivy', 0, 10, 14],
    ['t7', 'p-nordic', 'Storyboard — 30s cutdown', 'storyboard', 'motion', 'low', 'm-ivy', 2, 12, 5],
    ['t8', 'p-halcyon', 'Logo system & construction', 'approved', 'branding', 'normal', 'm-ana', -38, -10, 24],
    ['t9', 'p-halcyon', 'Packaging dielines v3', 'production', 'graphic', 'urgent', 'm-tom', -6, 3, 16, 'Front / side / back for 250g bag. Print-ready CMYK.'],
    ['t10', 'p-halcyon', 'Social reels 05–07', 'production', 'smm', 'normal', 'm-ivy', -1, 9, 12],
    ['t11', 'p-halcyon', 'Brand guidelines PDF', 'storyboard', 'branding', 'low', 'm-ana', 1, 18, 10],
    ['t12', 'p-halcyon', 'Reel 08 — brief & assets', 'briefing', 'smm', 'low', 'm-noa', 4, 20, 3],
    ['t13', 'p-halcyon', 'Social carousel — Drop 03', 'review', 'smm', 'normal', 'm-tom', -4, 0, 4],
    ['t14', 'p-vanta', '3D product renders (8)', 'approved', '3d', 'normal', 'm-tom', -55, -25, 30],
    ['t15', 'p-vanta', 'Turntable animation 02', 'grading', '3d', 'urgent', 'm-ivy', -7, 2, 12],
    ['t16', 'p-vanta', 'Launch motion spot', 'production', 'motion', 'urgent', 'm-ivy', -5, 6, 20],
    ['t17', 'p-vanta', 'Spot VO & music licensing', 'briefing', 'video', 'normal', 'm-noa', -1, 3, 3],
    ['t18', 'p-meridian', 'Episode 2 — animatic', 'storyboard', 'motion', 'normal', 'm-ivy', -6, 7, 14],
    ['t19', 'p-meridian', 'Episode 2 — illustration', 'production', 'graphic', 'normal', 'm-tom', 0, 14, 12],
    ['t20', 'p-meridian', 'Episode 3 — script & assets', 'briefing', 'video', 'low', 'm-noa', 8, 22, 4],
    ['t21', 'p-meridian', 'Episode 1 — final export', 'approved', 'video', 'normal', 'm-kai', -40, -30, 16],
    ['t22', 'p-orbit', 'Album cover artwork', 'approved', 'graphic', 'normal', 'm-tom', -200, -170, 20],
    ['t23', 'p-nordic', 'Logo sting for end card', 'briefing', 'motion', 'normal', null, 5, 14, 4],
    ['t24', 'p-halcyon', 'Packaging photography retouch', 'briefing', 'graphic', 'normal', 'm-tom', 6, 16, 6],
  ];

  const tasks: Task[] = raw.map(([id, projectId, title, stage, service, priority, assigneeId, s, e, est, desc], i) => ({
    id, projectId, title, stage, service, priority, assigneeId,
    startDate: d(s), dueDate: d(e), estimateMinutes: est * 60, position: i,
    description: desc ?? '', createdAt: ts(s),
  }));

  // Time entries: deterministic pseudo-random spread, some tasks over budget.
  const time_entries: TimeEntry[] = [];
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const spent: Record<string, number> = { t1: 1.0, t2: 0.95, t3: 0.45, t4: 0.3, t5: 1.2, t6: 0.2, t8: 1.15, t9: 0.7, t10: 0.35, t13: 0.9, t14: 0.92, t15: 0.85, t16: 0.4, t18: 0.5, t19: 0.1, t21: 1.05, t22: 0.95 };
  tasks.forEach((t) => {
    const ratio = spent[t.id];
    if (!ratio || !t.assigneeId) return;
    let remaining = Math.round(t.estimateMinutes * ratio);
    // spread entries between the task start (or 3 weeks ago) and today
    const sinceStart = Math.max(0, Math.floor((now.getTime() - new Date(t.startDate).getTime()) / 86_400_000));
    const end = Math.max(0, -Math.min(0, Math.floor((new Date(t.dueDate).getTime() - now.getTime()) / 86_400_000)));
    let n = 0;
    while (remaining > 0) {
      const chunk = Math.min(remaining, 60 + Math.round(rnd() * 180));
      const window = Math.max(1, Math.min(sinceStart, 21) - end + 1);
      const dayOffset = -(end + Math.floor(rnd() * window));
      const startedAt = addDays(now, dayOffset);
      startedAt.setHours(9 + Math.floor(rnd() * 8), Math.floor(rnd() * 60), 0, 0);
      time_entries.push({
        id: `te-${t.id}-${n++}`, taskId: t.id, memberId: t.assigneeId, startedAt: startedAt.toISOString(),
        minutes: chunk, note: ['Editing pass', 'Revisions', 'Client feedback round', 'Exports & QC', 'Layout iteration', ''][Math.floor(rnd() * 6)],
        billable: rnd() > 0.12, source: rnd() > 0.5 ? 'timer' : 'manual',
      });
      remaining -= chunk;
    }
  });

  const assets: Asset[] = [
    { id: 'a-film', projectId: 'p-nordic', taskId: 't2', title: 'SS27 Hero Film', kind: 'video', createdAt: ts(-6) },
    { id: 'a-poster', projectId: 'p-nordic', taskId: 't5', title: 'Key Visual Poster — A1', kind: 'image', createdAt: ts(-5) },
    { id: 'a-board', projectId: 'p-nordic', taskId: 't7', title: '30s Cutdown Storyboard', kind: 'image', createdAt: ts(-1) },
    { id: 'a-logo', projectId: 'p-halcyon', taskId: 't8', title: 'Halcyon Primary Mark', kind: 'image', createdAt: ts(-12) },
    { id: 'a-pack', projectId: 'p-halcyon', taskId: 't9', title: 'Packaging Dieline', kind: 'image', createdAt: ts(-3) },
    { id: 'a-social', projectId: 'p-halcyon', taskId: 't13', title: 'Drop 03 Carousel', kind: 'image', createdAt: ts(-2) },
    { id: 'a-guide', projectId: 'p-halcyon', taskId: 't8', title: 'Brand Guidelines (print master)', kind: 'file', createdAt: ts(-9) },
    { id: 'a-ep1', projectId: 'p-meridian', taskId: 't21', title: 'Episode 1 — Master', kind: 'video', createdAt: ts(-30) },
  ];

  const art = (variant: string, title: string, accent: string) =>
    `art://${variant}?title=${encodeURIComponent(title)}&accent=${encodeURIComponent(accent)}`;

  const asset_versions: AssetVersion[] = [
    { id: 'v-film-1', assetId: 'a-film', label: 'v1.0', url: 'https://drive.google.com/file/d/demo-ss27-v10/view', previewUrl: VIDEO_DEMO, provider: 'drive', sizeLabel: '2.4 GB', durationSeconds: 24, notes: 'First assembly.', isFinal: false, createdAt: ts(-6) },
    { id: 'v-film-2', assetId: 'a-film', label: 'v1.1', url: 'https://drive.google.com/file/d/demo-ss27-v11/view', previewUrl: VIDEO_DEMO, provider: 'drive', sizeLabel: '2.5 GB', durationSeconds: 24, notes: 'Tightened opening, new music bed.', isFinal: false, createdAt: ts(-1, 9) },
    { id: 'v-poster-1', assetId: 'a-poster', label: 'v1.0', url: '#', previewUrl: art('poster', 'NORDIC', '#e11d48'), provider: 'direct', sizeLabel: '84 MB', durationSeconds: null, notes: 'Red circle exploration.', isFinal: false, createdAt: ts(-5) },
    { id: 'v-poster-2', assetId: 'a-poster', label: 'v1.1', url: '#', previewUrl: art('poster', 'NORDIC', '#6366f1'), provider: 'direct', sizeLabel: '86 MB', durationSeconds: null, notes: 'Switched to SS27 indigo.', isFinal: false, createdAt: ts(-2) },
    { id: 'v-board-1', assetId: 'a-board', label: 'v1.0', url: '#', previewUrl: art('storyboard', '', '#6366f1'), provider: 'direct', sizeLabel: '12 MB', durationSeconds: null, notes: '', isFinal: false, createdAt: ts(-1) },
    { id: 'v-logo-1', assetId: 'a-logo', label: 'v1.0', url: '#', previewUrl: art('logo', 'Halcyon', '#f59e0b'), provider: 'direct', sizeLabel: '4 MB', durationSeconds: null, notes: '', isFinal: false, createdAt: ts(-20) },
    { id: 'v-logo-2', assetId: 'a-logo', label: 'Final', url: 'https://www.dropbox.com/sh/demo-halcyon-logo', previewUrl: art('logo', 'Halcyon', '#f59e0b'), provider: 'dropbox', sizeLabel: '38 MB · ZIP', durationSeconds: null, notes: 'SVG, PNG, PDF + mono variants.', isFinal: true, createdAt: ts(-10) },
    { id: 'v-pack-1', assetId: 'a-pack', label: 'v1.0', url: '#', previewUrl: art('packaging', 'HALCYON', '#f59e0b'), provider: 'direct', sizeLabel: '140 MB', durationSeconds: null, notes: '', isFinal: false, createdAt: ts(-3) },
    { id: 'v-social-1', assetId: 'a-social', label: 'v1.0', url: '#', previewUrl: art('social', 'Halcyon', '#f59e0b'), provider: 'direct', sizeLabel: '6 MB', durationSeconds: null, notes: '', isFinal: false, createdAt: ts(-2) },
    { id: 'v-guide-1', assetId: 'a-guide', label: 'Final', url: 'https://drive.google.com/file/d/demo-halcyon-guidelines/view', previewUrl: '', provider: 'drive', sizeLabel: '212 MB · PDF', durationSeconds: null, notes: '64pp print master.', isFinal: true, createdAt: ts(-9) },
    { id: 'v-ep1-1', assetId: 'a-ep1', label: 'Final', url: 'https://www.dropbox.com/s/demo-meridian-ep1', previewUrl: VIDEO_DEMO, provider: 'dropbox', sizeLabel: '1.1 GB · ProRes', durationSeconds: 24, notes: 'Broadcast master + web H.264.', isFinal: true, createdAt: ts(-30) },
  ];

  const c = (
    id: string, o: Partial<Comment> & Pick<Comment, 'authorName' | 'authorRole' | 'body' | 'createdAt'>,
  ): Comment => ({ id, taskId: null, versionId: null, internal: false, timecode: null, pinX: null, pinY: null, resolved: false, ...o });

  const comments: Comment[] = [
    c('cm1', { versionId: 'v-film-1', authorName: 'Freya Olsen', authorRole: 'client', body: 'Opening feels slow — can we get to the product faster?', timecode: 3, resolved: true, createdAt: ts(-5) }),
    c('cm2', { versionId: 'v-film-2', authorName: 'Freya Olsen', authorRole: 'client', body: 'Fix colour grading here — too warm vs. our palette.', timecode: 14, createdAt: ts(-1, 15) }),
    c('cm3', { versionId: 'v-film-2', authorName: 'Freya Olsen', authorRole: 'client', body: 'Love the type hit on the end card. Can it hold 1s longer?', timecode: 19, createdAt: ts(-1, 15) }),
    c('cm4', { versionId: 'v-film-2', authorName: 'Kai Moreno', authorRole: 'studio', body: 'Warm shift is the LUT on the B-cam clips. Regrading tonight.', timecode: 14, internal: true, createdAt: ts(-1, 17) }),
    c('cm5', { versionId: 'v-poster-2', authorName: 'Freya Olsen', authorRole: 'client', body: 'Can the circle be ~10% smaller?', pinX: 0.65, pinY: 0.34, createdAt: ts(-1, 11) }),
    c('cm6', { versionId: 'v-poster-2', authorName: 'Freya Olsen', authorRole: 'client', body: 'Add “Available in stores 03.27” under the subline.', pinX: 0.32, pinY: 0.85, createdAt: ts(-1, 11) }),
    c('cm7', { versionId: 'v-poster-2', authorName: 'Tomás Ruiz', authorRole: 'studio', body: 'Baseline grid is off by 4px on the bars — fixing.', pinX: 0.3, pinY: 0.53, internal: true, createdAt: ts(-1, 12) }),
    c('cm8', { versionId: 'v-social-1', authorName: 'Marcus Webb', authorRole: 'client', body: 'Use the new price — 25% not 30%.', pinX: 0.76, pinY: 0.88, createdAt: ts(0, 9) }),
    c('cm9', { taskId: 't3', authorName: 'Ana Lindqvist', authorRole: 'studio', body: 'Client is sensitive on warmth. Keep skin tones neutral, push shadows cooler.', internal: true, createdAt: ts(-1, 18) }),
    c('cm10', { taskId: 't9', authorName: 'Noa Haddad', authorRole: 'studio', body: 'Printer needs files by Thursday EOD for the press slot.', internal: true, createdAt: ts(-2) }),
    c('cm11', { taskId: 't2', authorName: 'Kai Moreno', authorRole: 'studio', body: 'v1.1 uploaded to the handover hub.', internal: false, createdAt: ts(-1, 9) }),
  ];

  return { members, clients, client_logs, projects, packages, milestones, tasks, time_entries, assets, asset_versions, comments };
}
