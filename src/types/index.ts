/* ──────────────────────────────────────────────────────────────
   Domain model. Every entity maps 1:1 to a Supabase table
   (camelCase here ⇄ snake_case in Postgres, see lib/case.ts).
   ────────────────────────────────────────────────────────────── */

export type Stage =
  | 'briefing'
  | 'storyboard'
  | 'production'
  | 'grading'
  | 'review'
  | 'approved';

export type Service =
  | 'graphic'
  | 'video'
  | 'motion'
  | 'smm'
  | '3d'
  | 'branding';

export type Priority = 'urgent' | 'normal' | 'low';

export type Role = 'owner' | 'designer' | 'editor' | 'motion' | 'producer';

export interface Member {
  id: string;
  name: string;
  role: Role;
  initials: string;
  hourlyRate: number;
  weeklyCapacity: number; // hours
}

export type ClientStatus = 'active' | 'lead' | 'archived';

export interface Client {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  status: ClientStatus;
  accent: string; // hex
  createdAt: string;
}

export type Channel = 'email' | 'call' | 'meeting' | 'slack' | 'whatsapp';

export interface ClientLog {
  id: string;
  clientId: string;
  channel: Channel;
  summary: string;
  createdAt: string;
}

export type ProjectStatus = 'active' | 'paused' | 'delivered';

export interface Project {
  id: string;
  clientId: string;
  packageId: string | null;
  code: string; // e.g. NRD-024
  name: string;
  status: ProjectStatus;
  startDate: string;
  dueDate: string;
  createdAt: string;
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  description: string;
  stage: Stage;
  service: Service;
  priority: Priority;
  assigneeId: string | null;
  startDate: string; // yyyy-mm-dd
  dueDate: string; // yyyy-mm-dd
  estimateMinutes: number;
  position: number; // order inside a stage column
  createdAt: string;
}

export interface TimeEntry {
  id: string;
  taskId: string;
  memberId: string;
  startedAt: string;
  minutes: number;
  note: string;
  billable: boolean;
  source: 'timer' | 'manual';
}

export type AssetKind = 'video' | 'image' | 'file';

export interface Asset {
  id: string;
  projectId: string;
  taskId: string | null;
  title: string;
  kind: AssetKind;
  createdAt: string;
}

export type Provider = 'direct' | 'drive' | 'dropbox';

export interface AssetVersion {
  id: string;
  assetId: string;
  label: string; // v1.0, v1.1, Final
  url: string; // download / share link
  previewUrl: string; // what the viewer renders
  provider: Provider;
  sizeLabel: string;
  durationSeconds: number | null; // video only
  notes: string;
  isFinal: boolean;
  createdAt: string;
}

/**
 * Unified comment model.
 *  - On a task: studio discussion. `internal` hides it from the client portal.
 *  - On an asset version: review feedback, optionally anchored to a
 *    video timecode (seconds) or an image pin (0–1 relative coordinates).
 */
export interface Comment {
  id: string;
  taskId: string | null;
  versionId: string | null;
  authorName: string;
  authorRole: 'studio' | 'client';
  body: string;
  internal: boolean;
  timecode: number | null;
  pinX: number | null;
  pinY: number | null;
  resolved: boolean;
  createdAt: string;
}

export interface PackageItem {
  label: string;
  qty: number;
  done: number;
}

export interface Package {
  id: string;
  clientId: string;
  name: string;
  price: number;
  currency: string;
  items: PackageItem[];
  createdAt: string;
}

export type MilestoneStatus = 'pending' | 'due' | 'paid';

export interface Milestone {
  id: string;
  packageId: string;
  label: string;
  percent: number;
  status: MilestoneStatus;
  dueDate: string;
  paidAt: string | null;
  position: number;
}

/* Collections held in the store, keyed by Supabase table name. */
export interface Collections {
  members: Member[];
  clients: Client[];
  client_logs: ClientLog[];
  projects: Project[];
  tasks: Task[];
  time_entries: TimeEntry[];
  assets: Asset[];
  asset_versions: AssetVersion[];
  comments: Comment[];
  packages: Package[];
  milestones: Milestone[];
}

export type TableName = keyof Collections;
export type Row<T extends TableName> = Collections[T][number];

export interface ActiveTimer {
  taskId: string;
  memberId: string;
  startedAt: number; // epoch ms
}
