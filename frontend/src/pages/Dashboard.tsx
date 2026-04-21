import { Users, BedDouble, AlertTriangle, FlaskConical, DollarSign, UserCheck } from 'lucide-react'
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import StatCard from '../components/StatCard'
import LoadingSpinner from '../components/LoadingSpinner'
import { useApi } from '../hooks/useApi'
import { getOverview, getAdmissionTrends, getDepartmentLoad, getStaffUtilization } from '../utils/api'

const COLORS = ['#06b6d4', '#22d3ee', '#67e8f9', '#a5f3fc', '#0e7490', '#164e63']

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="card">
      <div className="card-header">
        <h3 className="text-sm font-semibold text-slate-200">{title}</h3>
      </div>
      <div className="p-4">{children}</div>
    </div>
  )
}

const ttStyle = { backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#e2e8f0', fontSize: '12px' }

export default function Dashboard() {
  const { data: overview, loading: ol } = useApi(() => getOverview() as any)
  const { data: trends } = useApi(() => getAdmissionTrends() as any)
  const { data: deptLoad } = useApi(() => getDepartmentLoad() as any)
  const { data: staffUtil } = useApi(() => getStaffUtilization() as any)

  if (ol) return <LoadingSpinner />

  const ov = overview as any

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-100">Hospital Overview</h1>
        <p className="text-slate-500 text-sm mt-0.5">Real-time clinical & operational metrics</p>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard
          title="Total Patients"
          value={ov?.patients?.total ?? '—'}
          subtitle={`${ov?.patients?.admitted ?? 0} admitted`}
          icon={<Users className="h-5 w-5" />}
          color="cyan"
        />
        <StatCard
          title="ICU Patients"
          value={ov?.patients?.icu ?? '—'}
          subtitle="Critical care"
          icon={<AlertTriangle className="h-5 w-5" />}
          color="red"
        />
        <StatCard
          title="Bed Occupancy"
          value={`${ov?.beds?.occupancy_rate ?? 0}%`}
          subtitle={`${ov?.beds?.occupied ?? 0} / ${ov?.beds?.total ?? 0} beds`}
          icon={<BedDouble className="h-5 w-5" />}
          color="amber"
        />
        <StatCard
          title="ER Visits"
          value={ov?.emergency?.total_visits ?? '—'}
          subtitle={`Avg wait: ${ov?.emergency?.avg_wait_min ?? 0} min`}
          icon={<AlertTriangle className="h-5 w-5" />}
          color="amber"
        />
        <StatCard
          title="Lab Pending"
          value={ov?.lab?.pending ?? '—'}
          subtitle={`${ov?.lab?.critical_values ?? 0} critical`}
          icon={<FlaskConical className="h-5 w-5" />}
          color="purple"
        />
        <StatCard
          title="Revenue"
          value={`$${((ov?.finance?.total_revenue ?? 0) / 1000).toFixed(0)}K`}
          subtitle={`${ov?.finance?.pending_claims ?? 0} pending claims`}
          icon={<DollarSign className="h-5 w-5" />}
          color="emerald"
        />
      </div>

      {/* Staff + Beds row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="card p-5">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4">Staff on Duty</p>
          <div className="flex items-end gap-3">
            <p className="text-4xl font-bold text-cyan-400">{ov?.staff?.on_duty ?? '—'}</p>
            <div className="mb-1">
              <p className="text-slate-500 text-sm">of {ov?.staff?.total ?? '—'} total</p>
              <div className="flex items-center gap-1 mt-1">
                <div className="pulse-dot bg-emerald-400" />
                <span className="text-xs text-emerald-400">Active shifts</span>
              </div>
            </div>
          </div>
          <div className="mt-4 bg-slate-700 rounded-full h-2">
            <div
              className="bg-cyan-500 h-2 rounded-full transition-all"
              style={{ width: `${ov?.staff?.on_duty && ov?.staff?.total ? (ov.staff.on_duty / ov.staff.total * 100).toFixed(0) : 0}%` }}
            />
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {ov?.staff?.on_duty && ov?.staff?.total
              ? `${(ov.staff.on_duty / ov.staff.total * 100).toFixed(0)}% staffing rate`
              : ''}
          </p>
        </div>

        <div className="card p-5">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4">Bed Status</p>
          <div className="space-y-2">
            {[
              { label: 'Occupied', val: ov?.beds?.occupied ?? 0, color: 'bg-red-400' },
              { label: 'Available', val: ov?.beds?.available ?? 0, color: 'bg-emerald-400' },
            ].map(({ label, val, color }) => (
              <div key={label}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-400">{label}</span>
                  <span className="text-slate-300 font-medium">{val}</span>
                </div>
                <div className="bg-slate-700 rounded-full h-1.5">
                  <div
                    className={`${color} h-1.5 rounded-full`}
                    style={{ width: `${ov?.beds?.total ? (val / ov.beds.total * 100).toFixed(0) : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-5">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4">Lab Summary</p>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Total Tests', val: ov?.lab?.total_tests, color: 'text-cyan-400' },
              { label: 'Pending', val: ov?.lab?.pending, color: 'text-amber-400' },
              { label: 'Critical', val: ov?.lab?.critical_values, color: 'text-red-400' },
              { label: 'ER Critical', val: ov?.emergency?.critical, color: 'text-red-400' },
            ].map(({ label, val, color }) => (
              <div key={label} className="bg-slate-700/50 rounded-lg p-2.5">
                <p className="text-[10px] text-slate-500">{label}</p>
                <p className={`text-lg font-bold ${color}`}>{val ?? '—'}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Section title="Monthly Admissions">
          {(trends as any[])?.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={trends as any[]}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="month" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip contentStyle={ttStyle} />
                <Line type="monotone" dataKey="admissions" stroke="#06b6d4" strokeWidth={2} dot={{ fill: '#06b6d4', r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : <div className="h-[220px] flex items-center justify-center text-slate-600 text-sm">Loading…</div>}
        </Section>

        <Section title="Department Load">
          {(deptLoad as any[])?.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={(deptLoad as any[]).slice(0, 8)} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <YAxis dataKey="department" type="category" tick={{ fill: '#94a3b8', fontSize: 10 }} width={90} />
                <Tooltip contentStyle={ttStyle} />
                <Bar dataKey="total" fill="#06b6d4" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <div className="h-[220px] flex items-center justify-center text-slate-600 text-sm">Loading…</div>}
        </Section>
      </div>

      {/* Staff Utilization */}
      {(staffUtil as any[])?.length > 0 && (
        <Section title="Staff Utilization by Role">
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={staffUtil as any[]}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="role" tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <Tooltip contentStyle={ttStyle} />
              <Legend wrapperStyle={{ color: '#94a3b8', fontSize: 12 }} />
              <Bar dataKey="on_duty" fill="#06b6d4" name="On Duty" radius={[4, 4, 0, 0]} />
              <Bar dataKey="count" fill="#334155" name="Total" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Section>
      )}
    </div>
  )
}
