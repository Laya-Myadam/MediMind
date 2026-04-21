import { useState } from 'react'
import { FlaskConical, AlertCircle, CheckCircle, Clock, Loader, Brain } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { useApi } from '../../hooks/useApi'
import { getLabs, getLabStats, interpretLab } from '../../utils/api'
import StatCard from '../../components/StatCard'
import { statusBadge } from '../../components/Badge'

const ttStyle = { backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#e2e8f0', fontSize: '11px' }

export default function Lab() {
  const [criticalOnly, setCriticalOnly] = useState(false)
  const [statusFilter, setStatusFilter] = useState('')
  const { data: labs } = useApi(() => getLabs({ status: statusFilter, critical_only: criticalOnly }) as any, [statusFilter, criticalOnly])
  const { data: stats } = useApi(() => getLabStats() as any)

  // AI Interpret
  const [selLab, setSelLab] = useState<any>(null)
  const [interpretation, setInterpretation] = useState<string | null>(null)
  const [interpreting, setInterpreting] = useState(false)

  const st = stats as any
  const byTest = st?.by_test_type
    ? Object.entries(st.by_test_type).map(([k, v]) => ({ test: k, count: v })).sort((a: any, b: any) => b.count - a.count).slice(0, 10)
    : []

  async function doInterpret(lab: any) {
    setSelLab(lab); setInterpretation(null); setInterpreting(true)
    try {
      const res = await interpretLab({ test_name: lab.test_name, value: lab.result_value, unit: lab.unit, ref_min: lab.reference_min, ref_max: lab.reference_max })
      setInterpretation((res.data as any).interpretation)
    } catch (e: any) { setInterpretation(e.message) }
    setInterpreting(false)
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">Lab & Pathology</h1>
        <p className="text-slate-500 text-sm mt-0.5">Lab results, critical value alerts, and AI interpretation</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Tests" value={st?.total_tests ?? '—'} icon={<FlaskConical className="h-5 w-5" />} color="cyan" />
        <StatCard title="Pending" value={st?.pending ?? '—'} icon={<Clock className="h-5 w-5" />} color="amber" />
        <StatCard title="Critical Values" value={st?.critical ?? '—'} icon={<AlertCircle className="h-5 w-5" />} color="red" />
        <StatCard title="Completed" value={st?.completed ?? '—'} icon={<CheckCircle className="h-5 w-5" />} color="emerald" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          {/* Filters */}
          <div className="card p-4 flex flex-wrap gap-3">
            <select className="select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Completed">Completed</option>
            </select>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={criticalOnly} onChange={(e) => setCriticalOnly(e.target.checked)} className="accent-cyan-500" />
              <span className="text-sm text-slate-300">Critical only</span>
            </label>
          </div>

          {/* Table */}
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="table-head">
                    {['Patient', 'Test', 'Value', 'Unit', 'Reference', 'Date', 'Status', 'Action'].map((h) => (
                      <th key={h} className="px-4 py-3 text-left">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {((labs as any)?.data ?? []).map((l: any) => (
                    <tr key={l.id} className={`table-row ${l.is_critical ? 'bg-red-500/5' : ''}`}>
                      <td className="px-4 py-3 text-cyan-400 font-mono text-xs">{l.patient_id}</td>
                      <td className="px-4 py-3 text-slate-200 font-medium">{l.test_name}</td>
                      <td className="px-4 py-3">
                        <span className={`font-mono font-bold text-sm ${l.is_critical ? 'text-red-400' : 'text-slate-200'}`}>
                          {l.result_value}
                        </span>
                        {l.is_critical && <AlertCircle className="inline h-3 w-3 text-red-400 ml-1" />}
                      </td>
                      <td className="px-4 py-3 text-slate-500 text-xs">{l.unit}</td>
                      <td className="px-4 py-3 text-slate-500 text-xs">{l.reference_min}–{l.reference_max}</td>
                      <td className="px-4 py-3 text-slate-500 text-xs">{l.result_date}</td>
                      <td className="px-4 py-3">{statusBadge(l.status)}</td>
                      <td className="px-4 py-3">
                        <button onClick={() => doInterpret(l)} className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1">
                          <Brain className="h-3 w-3" /> AI
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {/* Test type chart */}
          <div className="card p-4">
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Tests by Type</h4>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={byTest} layout="vertical">
                <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <YAxis dataKey="test" type="category" tick={{ fill: '#94a3b8', fontSize: 10 }} width={80} />
                <Tooltip contentStyle={ttStyle} />
                <Bar dataKey="count" fill="#06b6d4" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* AI Interpretation Panel */}
          <div className="card p-4">
            <div className="flex items-center gap-2 mb-3">
              <Brain className="h-4 w-4 text-cyan-400" />
              <h4 className="text-sm font-semibold text-slate-200">AI Interpretation</h4>
            </div>
            {selLab ? (
              <div className="space-y-2">
                <div className="bg-slate-700/50 rounded-lg p-3">
                  <p className="text-xs text-slate-400">{selLab.test_name}</p>
                  <p className="text-lg font-bold text-slate-200">{selLab.result_value} {selLab.unit}</p>
                  <p className="text-xs text-slate-500">Ref: {selLab.reference_min}–{selLab.reference_max}</p>
                </div>
                {interpreting ? (
                  <div className="flex items-center gap-2 text-sm text-slate-400 py-2">
                    <Loader className="h-4 w-4 animate-spin text-cyan-400" />
                    Consulting Groq…
                  </div>
                ) : interpretation ? (
                  <p className="text-xs text-slate-300 leading-relaxed">{interpretation}</p>
                ) : null}
              </div>
            ) : (
              <p className="text-xs text-slate-500">Click the AI button on any lab result to get an interpretation.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
