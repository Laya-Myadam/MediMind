import { useState } from 'react'
import { AlertTriangle, Clock, BedDouble, Users, Loader, Zap } from 'lucide-react'
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { useApi } from '../../hooks/useApi'
import { getERStats, getERVisits, getBedStatus, triageScore } from '../../utils/api'
import StatCard from '../../components/StatCard'
import LoadingSpinner from '../../components/LoadingSpinner'

const TRIAGE_COLORS = { '1': '#ef4444', '2': '#f97316', '3': '#f59e0b', '4': '#22c55e', '5': '#06b6d4' }
const TRIAGE_LABELS: Record<string, string> = { '1': 'Immediate', '2': 'Emergent', '3': 'Urgent', '4': 'Less Urgent', '5': 'Non-Urgent' }
const PIE_COLORS = ['#ef4444', '#f97316', '#f59e0b', '#22c55e', '#06b6d4']
const ttStyle = { backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#e2e8f0', fontSize: '11px' }

export default function Emergency() {
  const { data: stats } = useApi(() => getERStats() as any)
  const { data: visits } = useApi(() => getERVisits() as any)
  const { data: beds } = useApi(() => getBedStatus() as any)

  // AI Triage
  const [tsSymptoms, setTsSymptoms] = useState('')
  const [tsAge, setTsAge] = useState('')
  const [tsHR, setTsHR] = useState('')
  const [tsBP, setTsBP] = useState('')
  const [tsSpO2, setTsSpO2] = useState('')
  const [tsResult, setTsResult] = useState<any>(null)
  const [tsLoading, setTsLoading] = useState(false)

  const st = stats as any
  const bedSummary = (beds as any)?.summary ?? {}

  const triageChartData = st?.triage_distribution
    ? Object.entries(st.triage_distribution).map(([k, v]) => ({
        name: `L${k} ${TRIAGE_LABELS[k]}`,
        value: v as number,
        fill: (TRIAGE_COLORS as any)[k],
      }))
    : []

  const complaintData = st?.chief_complaints
    ? Object.entries(st.chief_complaints)
        .sort((a, b) => (b[1] as number) - (a[1] as number))
        .slice(0, 8)
        .map(([k, v]) => ({ complaint: k, count: v }))
    : []

  async function runTriage() {
    setTsLoading(true); setTsResult(null)
    try {
      const res = await triageScore({
        symptoms: tsSymptoms, age: tsAge,
        vitals: { heart_rate: tsHR, blood_pressure: tsBP, spo2: tsSpO2 },
      })
      const raw = (res.data as any).result ?? ''
      try {
        const match = raw.match(/\{[\s\S]+\}/)
        setTsResult(match ? JSON.parse(match[0]) : raw)
      } catch { setTsResult(raw) }
    } catch (e: any) { setTsResult(e.message) }
    setTsLoading(false)
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">Emergency Department</h1>
        <p className="text-slate-500 text-sm mt-0.5">Triage management, bed status, and AI-assisted ESI scoring</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total ER Visits" value={st?.total_visits ?? '—'} icon={<Users className="h-5 w-5" />} color="cyan" />
        <StatCard title="Avg Wait Time" value={`${st?.avg_wait_time_min ?? 0} min`} icon={<Clock className="h-5 w-5" />} color="amber" />
        <StatCard title="Critical (L1+L2)" value={st?.critical_patients ?? '—'} icon={<AlertTriangle className="h-5 w-5" />} color="red" />
        <StatCard title="ER Beds" value={`${st?.er_bed_occupancy ?? 0}/${st?.er_bed_total ?? 0}`} subtitle="Occupied/Total" icon={<BedDouble className="h-5 w-5" />} color="blue" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Charts */}
        <div className="lg:col-span-2 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="card p-4">
              <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Triage Distribution</h4>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={triageChartData} dataKey="value" cx="50%" cy="50%" outerRadius={75}
                    label={({ name, percent }) => `${name.split(' ')[0]}: ${(percent * 100).toFixed(0)}%`}
                    labelLine={false}>
                    {triageChartData.map((e, i) => <Cell key={i} fill={e.fill} />)}
                  </Pie>
                  <Tooltip contentStyle={ttStyle} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="card p-4">
              <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Chief Complaints</h4>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={complaintData} layout="vertical">
                  <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                  <YAxis dataKey="complaint" type="category" tick={{ fill: '#94a3b8', fontSize: 9 }} width={80} />
                  <Tooltip contentStyle={ttStyle} />
                  <Bar dataKey="count" fill="#06b6d4" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Bed Heatmap by Ward */}
          <div className="card p-4">
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Bed Occupancy by Ward</h4>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {Object.entries(bedSummary).map(([ward, data]: [string, any]) => {
                const pct = data.total ? (data.occupied / data.total * 100) : 0
                return (
                  <div key={ward} className="bg-slate-700/50 rounded-xl p-3 border border-slate-600/50">
                    <p className="text-xs font-semibold text-slate-300">{ward}</p>
                    <div className="flex items-end gap-2 mt-1">
                      <p className={`text-xl font-bold ${pct > 85 ? 'text-red-400' : pct > 60 ? 'text-amber-400' : 'text-emerald-400'}`}>{pct.toFixed(0)}%</p>
                      <p className="text-xs text-slate-500 mb-0.5">{data.occupied}/{data.total}</p>
                    </div>
                    <div className="bg-slate-600 rounded-full h-1.5 mt-1.5">
                      <div className={`h-1.5 rounded-full ${pct > 85 ? 'bg-red-400' : pct > 60 ? 'bg-amber-400' : 'bg-emerald-400'}`}
                        style={{ width: `${pct.toFixed(0)}%` }} />
                    </div>
                    {data.maintenance > 0 && <p className="text-[10px] text-amber-400/70 mt-0.5">{data.maintenance} in maintenance</p>}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Visit Table */}
          <div className="card overflow-hidden">
            <div className="card-header"><h3 className="text-sm font-semibold text-slate-200">Recent ER Visits</h3></div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="table-head">
                    {['Patient', 'Arrival', 'Triage', 'Chief Complaint', 'Wait (min)', 'Disposition', 'Physician'].map((h) => (
                      <th key={h} className="px-4 py-3 text-left">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {((visits as any)?.data ?? []).slice(0, 15).map((v: any) => (
                    <tr key={v.id} className="table-row">
                      <td className="px-4 py-3 text-slate-200 font-medium text-xs">{v.patient_name}</td>
                      <td className="px-4 py-3 text-slate-500 text-xs">{v.arrival_time?.slice(0, 16)}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full`}
                          style={{ color: (TRIAGE_COLORS as any)[v.triage_level], backgroundColor: (TRIAGE_COLORS as any)[v.triage_level] + '20' }}>
                          L{v.triage_level} {v.triage_label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-300 text-xs">{v.chief_complaint}</td>
                      <td className="px-4 py-3">
                        <span className={`text-sm font-semibold ${v.wait_time_min > 60 ? 'text-red-400' : v.wait_time_min > 30 ? 'text-amber-400' : 'text-emerald-400'}`}>
                          {v.wait_time_min}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-400 text-xs">{v.disposition}</td>
                      <td className="px-4 py-3 text-slate-500 text-xs">{v.attending_physician}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* AI Triage Tool */}
        <div className="card h-fit">
          <div className="card-header flex items-center gap-2">
            <Zap className="h-4 w-4 text-amber-400" />
            <h3 className="text-sm font-semibold text-slate-200">AI Triage Scoring (ESI)</h3>
          </div>
          <div className="p-4 space-y-3">
            <p className="text-xs text-slate-500">Enter patient info for AI-generated ESI triage level</p>
            <input className="input" placeholder="Age" value={tsAge} onChange={(e) => setTsAge(e.target.value)} />
            <textarea className="input resize-none" rows={3} placeholder="Symptoms / chief complaint" value={tsSymptoms} onChange={(e) => setTsSymptoms(e.target.value)} />
            <div className="grid grid-cols-3 gap-2">
              <input className="input text-xs" placeholder="HR" value={tsHR} onChange={(e) => setTsHR(e.target.value)} />
              <input className="input text-xs" placeholder="BP" value={tsBP} onChange={(e) => setTsBP(e.target.value)} />
              <input className="input text-xs" placeholder="SpO2" value={tsSpO2} onChange={(e) => setTsSpO2(e.target.value)} />
            </div>
            <button onClick={runTriage} disabled={!tsSymptoms || tsLoading} className="btn-primary w-full disabled:opacity-50 flex items-center justify-center gap-2">
              {tsLoading ? <><Loader className="h-4 w-4 animate-spin" /> Triaging…</> : 'Calculate Triage Score'}
            </button>

            {tsResult && typeof tsResult === 'object' && (
              <div className="space-y-3 mt-2">
                <div className="rounded-xl p-4 border text-center" style={{
                  backgroundColor: (TRIAGE_COLORS as any)[tsResult.esi_level] + '15',
                  borderColor: (TRIAGE_COLORS as any)[tsResult.esi_level] + '40',
                }}>
                  <p className="text-4xl font-black" style={{ color: (TRIAGE_COLORS as any)[tsResult.esi_level] }}>
                    ESI {tsResult.esi_level}
                  </p>
                  <p className="text-sm font-semibold text-slate-200 mt-1">{tsResult.label}</p>
                </div>
                <p className="text-xs text-slate-400">{tsResult.rationale}</p>
                {tsResult.immediate_actions?.length > 0 && (
                  <div className="bg-slate-700/50 rounded-lg p-3">
                    <p className="text-xs font-semibold text-slate-400 mb-1.5">Immediate Actions</p>
                    {tsResult.immediate_actions.map((a: string, i: number) => (
                      <p key={i} className="text-xs text-slate-300">• {a}</p>
                    ))}
                  </div>
                )}
              </div>
            )}
            {tsResult && typeof tsResult === 'string' && (
              <p className="text-xs text-slate-400 mt-2">{tsResult}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
