import { DollarSign, TrendingUp, AlertCircle, XCircle } from 'lucide-react'
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell } from 'recharts'
import { useApi } from '../../hooks/useApi'
import { getBillingStats, getRevenueTrend, getBills } from '../../utils/api'
import StatCard from '../../components/StatCard'
import { statusBadge } from '../../components/Badge'

const PIE_COLORS = ['#22c55e', '#f59e0b', '#06b6d4', '#ef4444', '#a78bfa']
const ttStyle = { backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#e2e8f0', fontSize: '11px' }

export default function Billing() {
  const { data: stats } = useApi(() => getBillingStats() as any)
  const { data: revenue } = useApi(() => getRevenueTrend() as any)
  const { data: bills } = useApi(() => getBills() as any)

  const st = stats as any
  const byStatusData = st?.by_status ? Object.entries(st.by_status).map(([k, v]) => ({ name: k, value: v as number })) : []
  const byInsurerData = st?.by_insurer
    ? Object.entries(st.by_insurer).map(([k, v]) => ({ insurer: k, revenue: Math.round(v as number) })).sort((a, b) => b.revenue - a.revenue)
    : []

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">Billing & Revenue Cycle</h1>
        <p className="text-slate-500 text-sm mt-0.5">Insurance claims, payment tracking, and denial analytics</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Revenue" value={`$${((st?.total_revenue ?? 0) / 1000).toFixed(0)}K`} icon={<DollarSign className="h-5 w-5" />} color="emerald" />
        <StatCard title="Pending" value={`$${((st?.total_pending ?? 0) / 1000).toFixed(0)}K`} icon={<AlertCircle className="h-5 w-5" />} color="amber" />
        <StatCard title="Denied" value={`$${((st?.total_denied ?? 0) / 1000).toFixed(0)}K`} icon={<XCircle className="h-5 w-5" />} color="red" />
        <StatCard title="Collection Rate" value={`${st?.collection_rate ?? 0}%`} subtitle={`Avg bill: $${st?.avg_bill ?? 0}`} icon={<TrendingUp className="h-5 w-5" />} color="blue" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          {/* Revenue Trend */}
          {(revenue as any[])?.length > 0 && (
            <div className="card p-4">
              <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Monthly Revenue Trend</h4>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={revenue as any[]}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="month" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                  <YAxis tickFormatter={(v) => `$${(v / 1000).toFixed(0)}K`} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                  <Tooltip contentStyle={ttStyle} formatter={(v: number) => [`$${v.toLocaleString()}`, '']} />
                  <Line type="monotone" dataKey="revenue" stroke="#22c55e" strokeWidth={2} dot={{ r: 3 }} name="Revenue" />
                  <Line type="monotone" dataKey="pending" stroke="#f59e0b" strokeWidth={1.5} dot={false} name="Pending" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Revenue by Insurer */}
          {byInsurerData.length > 0 && (
            <div className="card p-4">
              <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Revenue by Insurer</h4>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={byInsurerData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="insurer" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                  <YAxis tickFormatter={(v) => `$${(v / 1000).toFixed(0)}K`} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                  <Tooltip contentStyle={ttStyle} formatter={(v: number) => [`$${v.toLocaleString()}`, 'Revenue']} />
                  <Bar dataKey="revenue" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Bills Table */}
          <div className="card overflow-hidden">
            <div className="card-header"><h3 className="text-sm font-semibold text-slate-200">Recent Bills</h3></div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="table-head">
                    {['Patient', 'Date', 'Services', 'Total', 'Insurance', 'Patient Due', 'Status'].map((h) => (
                      <th key={h} className="px-4 py-3 text-left">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {((bills as any)?.data ?? []).slice(0, 20).map((b: any) => (
                    <tr key={b.id} className="table-row">
                      <td className="px-4 py-3 text-cyan-400 font-mono text-xs">{b.patient_id}</td>
                      <td className="px-4 py-3 text-slate-500 text-xs">{b.invoice_date}</td>
                      <td className="px-4 py-3 text-slate-400 text-xs">{b.services?.slice(0, 2).join(', ')}{b.services?.length > 2 ? '…' : ''}</td>
                      <td className="px-4 py-3 text-slate-200 font-mono">${b.total_amount?.toLocaleString()}</td>
                      <td className="px-4 py-3 text-emerald-400 text-xs font-mono">${b.insurance_covered?.toLocaleString()}</td>
                      <td className="px-4 py-3 text-amber-400 text-xs font-mono">${b.patient_due?.toLocaleString()}</td>
                      <td className="px-4 py-3">{statusBadge(b.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Pie + Stats */}
        <div className="space-y-4">
          {byStatusData.length > 0 && (
            <div className="card p-4">
              <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Bills by Status</h4>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={byStatusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={75}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                    {byStatusData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={ttStyle} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="card p-4 space-y-3">
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Summary</h4>
            {[
              { label: 'Total Bills', val: st?.total_bills, color: 'text-slate-200' },
              { label: 'Paid', val: st?.by_status?.Paid, color: 'text-emerald-400' },
              { label: 'Pending', val: st?.by_status?.Pending, color: 'text-amber-400' },
              { label: 'Denied', val: st?.by_status?.Denied, color: 'text-red-400' },
              { label: 'In Review', val: st?.by_status?.['In Review'], color: 'text-blue-400' },
            ].map(({ label, val, color }) => (
              <div key={label} className="flex justify-between items-center">
                <span className="text-xs text-slate-500">{label}</span>
                <span className={`text-sm font-semibold ${color}`}>{val ?? '—'}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
