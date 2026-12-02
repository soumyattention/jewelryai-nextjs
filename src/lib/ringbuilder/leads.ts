import type { LeadStatus } from '@/lib/supabase/database.types';

export const LEAD_STATUSES: { id: LeadStatus; label: string }[] = [
  { id: 'new', label: 'New' },
  { id: 'contacted', label: 'Contacted' },
  { id: 'quoted', label: 'Quoted' },
  { id: 'deposit', label: 'Deposit' },
  { id: 'closed_won', label: 'Closed — won' },
  { id: 'closed_lost', label: 'Closed — lost' },
];

export const STATUS_LABEL: Record<LeadStatus, string> = Object.fromEntries(
  LEAD_STATUSES.map((status) => [status.id, status.label])
) as Record<LeadStatus, string>;

export function isLeadStatus(value: string): value is LeadStatus {
  return LEAD_STATUSES.some((status) => status.id === value);
}
