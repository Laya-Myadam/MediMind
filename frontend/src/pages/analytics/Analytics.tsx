import { BarChart3, Users, UserCheck, TrendingUp } from 'lucide-react'
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, Legend, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis
} from 'recharts'
import { useApi } from '../../hooks/useApi'
import { getAdmissionTrends, getDepartmentLoad, getStaffUtilization, getStaffStats } from '../../utils/api'
import StatCard from '../../components/StatCard'
import LoadingSpinner from '../../components/LoadingSpinner'

const ttStyle = { backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#e2e8f0', fontSize: '11px' }

export default function Analytics() {
  const { data: trends, loading } = useApi(() => getAdmissionTrends() as any)
  const { data: deptLoad } = useApi(() => getDepartmentLoad() as any)
  const { data: staffUtil } = useApi(() => getStaffUtilization() as any)
  const { data: staffStats } = useApi(() => getStaffStats() as any)

  const ss = staffStats as any

  if (loading) return <LoadingSpinner />

  const radarData = ((staffUtil as any[]) ?? []).map((s) => ({
    role: s.role,
    utilization: Math.round(s.avg_utilization * 100),
    onDutyPct: s.count ? Math.round(s.on_duty / s.count * 100) : 0,
  }))

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">Operational Analytics</h1>
        <p className="text-slate-500 text-sm mt-0.5">Admissions, department performance, and staff utilization</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Staff" value={ss?.total ?? '—'} icon={<Users className="h-5 w-5" />} color="cyan" />
        <StatCard title="On Duty" value={ss?.on_duty ?? '—'} subtitle={`${ss?.total ? Math.round(ss.on_duty / ss.total * 100) : 0}% staffed`} icon={<UserCheck className="h-5 w-5" />} color="emerald" />
        <StatCard title="Avg Utilization" value={`${((ss?.avg_utilization ?? 0) * 100).toFixed(0)}%`} icon={<TrendingUp className="h-5 w-5" />} color="amber" />
        <StatCard title="Departments" value={Object.keys(ss?.by_department ?? {}).length} icon={<BarChart3 className="h-5 w-5" />} color="blue" />
      </div>

      {/* Admission Trend */}
      {(trends as any[])?.length > 0 && (
        <div className="card p-4">
          <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Monthly Admission Trends</h4>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={trends as any[]}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="month" tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <Tooltip contentStyle={ttStyle} />
              <Line type="monotone" dataKey="admissions" stroke="#06b6d4" strokeWidth={2.5} dot={{ fill: '#06b6d4', r: 4 }} activeDot={{ r: 6 }} name="Admissions" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Department Load */}
        <div className="card p-4">
          <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Department Patient Load</h4>
          {(deptLoad as any[])?.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={deptLoad as any[]} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <YAxis dataKey="department" type="category" tick={{ fill: '#94a3b8', fontSize: 10 }} width={90} />
                <Tooltip contentStyle={ttStyle} />
                <Legend wrapperStyle={{ color: '#94a3b8', fontSize: 11 }} />
                <Bar dataKey="admitted" stackId="a" fill="#06b6d4" name="Admitted" />
                <Bar dataKey="icu" stackId="a" fill="#ef4444" name="ICU" />
                <Bar dataKey="discharged" stackId="a" fill="#22c55e" name="Discharged" />
              </BarChart>
            </ResponsiveContainer>
          ) : <div className="h-[280px] flex items-center justify-center text-slate-600 text-sm">Loading…</div>}
        </div>

        {/* Staff Radar */}
        <div className="card p-4">
          <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Staff Utilization by Role</h4>
          {radarData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="#334155" />
                <PolarAngleAxis dataKey="role" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 9 }} />
                <Radar name="Utilization %" dataKey="utilization" stroke="#06b6d4" fill="#06b6d4" fillOpacity={0.3} />
                <Radar name="On Duty %" dataKey="onDutyPct" stroke="#22c55e" fill="#22c55e" fillOpacity={0.2} />
                <Tooltip contentStyle={ttStyle} />
                <Legend wrapperStyle={{ color: '#94a3b8', fontSize: 11 }} />
              </RadarChart>
            </ResponsiveContainer>
          ) : <div className="h-[280px] flex items-center justify-center text-slate-600 text-sm">Loading…</div>}
        </div>
      </div>

      {/* Staff by Role / Shift */}
      {ss && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="card p-4">
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Staff by Role</h4>
            <div className="space-y-2">
              {Object.entries(ss.by_role ?? {}).map(([role, count]) => (
                <div key={role}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-400">{role}</span>
                    <span className="text-slate-300 font-medium">{count as number}</span>
                  </div>
                  <div className="bg-slate-700 rounded-full h-1.5">
                    <div className="bg-cyan-500 h-1.5 rounded-full" style={{ width: `${((count as number) / (ss.total || 1) * 100).toFixed(0)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-4">
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Shift Distribution</h4>
            <div className="grid grid-cols-3 gap-3">
              {Object.entries(ss.shifts ?? {}).map(([shift, count]) => (
                <div key={shift} className="bg-slate-700/50 rounded-xl p-4 text-center border border-slate-600/50">
                  <p className="text-2xl font-bold text-cyan-400">{count as number}</p>
                  <p className="text-xs text-slate-500 mt-1">{shift}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
