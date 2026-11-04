import type { Channel, MilestoneStatus, Priority, Role, Service, Stage } from '@/types';

export interface StageMeta {
  id: Stage;
  index: string;
  label: string;
  short: string;
  /** What the client sees in the portal — no internal jargon. */
  clientLabel: string;
}

export const STAGES: StageMeta[] = [
  { id: 'briefing', index: '01', label: 'Briefing & Assets', short: 'Brief', clientLabel: 'Kick-off' },
  { id: 'storyboard', index: '02', label: 'Storyboard / Rough Cut', short: 'Rough', clientLabel: 'Concept' },
  { id: 'production', index: '03', label: 'Design / Animation', short: 'Make', clientLabel: 'In production' },
  { id: 'grading', index: '04', label: 'Sound Design & Grading', short: 'Polish', clientLabel: 'Finishing' },
  { id: 'review', index: '05', label: 'Client Review', short: 'Review', clientLabel: 'Awaiting your review' },
  { id: 'approved', index: '06', label: 'Approved & Exported', short: 'Done', clientLabel: 'Delivered' },
];

export const STAGE_BY_ID = Object.fromEntries(STAGES.map((s) => [s.id, s])) as Record<Stage, StageMeta>;

export const stageProgress = (stage: Stage) =>
  (STAGES.findIndex((s) => s.id === stage) + 1) / STAGES.length;

export const SERVICES: { id: Service; label: string; code: string; hue: string }[] = [
  { id: 'graphic', label: 'Graphic Design', code: 'GFX', hue: '#a3a3a3' },
  { id: 'video', label: 'Video Editing', code: 'VID', hue: '#6366f1' },
  { id: 'motion', label: 'Motion Design', code: 'MOT', hue: '#22d3ee' },
  { id: 'smm', label: 'SMM', code: 'SMM', hue: '#f59e0b' },
  { id: '3d', label: '3D', code: '3D', hue: '#a78bfa' },
  { id: 'branding', label: 'Branding', code: 'BRD', hue: '#f43f5e' },
];

export const SERVICE_BY_ID = Object.fromEntries(SERVICES.map((s) => [s.id, s])) as Record<
  Service,
  (typeof SERVICES)[number]
>;

export const PRIORITIES: { id: Priority; label: string }[] = [
  { id: 'urgent', label: 'Urgent' },
  { id: 'normal', label: 'Normal' },
  { id: 'low', label: 'Low' },
];

export const ROLE_LABEL: Record<Role, string> = {
  owner: 'Creative Director',
  designer: 'Designer',
  editor: 'Video Editor',
  motion: 'Motion Designer',
  producer: 'Producer',
};

export const CHANNEL_LABEL: Record<Channel, string> = {
  email: 'Email',
  call: 'Call',
  meeting: 'Meeting',
  slack: 'Slack',
  whatsapp: 'WhatsApp',
};

export const MILESTONE_LABEL: Record<MilestoneStatus, string> = {
  pending: 'Pending',
  due: 'Balance Due',
  paid: 'Paid',
};
