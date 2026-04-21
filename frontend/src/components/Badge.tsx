import clsx from 'clsx'

type BadgeVariant = 'green' | 'red' | 'amber' | 'blue' | 'cyan' | 'slate' | 'purple'

const variants: Record<BadgeVariant, string> = {
  green: 'badge-green',
  red: 'badge-red',
  amber: 'badge-amber',
  blue: 'badge-blue',
  cyan: 'badge-cyan',
  slate: 'badge-slate',
  purple: 'bg-purple-500/20 text-purple-400 border border-purple-500/30 text-xs font-medium px-2 py-0.5 rounded-full',
}

export default function Badge({ children, variant = 'slate' }: { children: React.ReactNode; variant?: BadgeVariant }) {
  return <span className={clsx(variants[variant])}>{children}</span>
}

export function statusBadge(status: string) {
  const map: Record<string, BadgeVariant> = {
    Admitted: 'blue',
    ICU: 'red',
    ER: 'amber',
    Discharged: 'green',
    Active: 'green',
    Critical: 'red',
    High: 'amber',
    Moderate: 'blue',
    Low: 'green',
    Paid: 'green',
    Pending: 'amber',
    Denied: 'red',
    'Partially Paid': 'blue',
    Completed: 'green',
    Final: 'green',
    Preliminary: 'amber',
    'Pending Review': 'amber',
    Dispensed: 'green',
    'On Hold': 'red',
    Normal: 'green',
    Abnormal: 'red',
  }
  return <Badge variant={map[status] ?? 'slate'}>{status}</Badge>
}
