import { useState } from 'react'
import { Globe, AlertTriangle, Users, TrendingDown, Loader } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend, PieChart, Pie, Cell } from 'recharts'
import { useApi } from '../../hooks/useApi'
import { getPopulationOverview, getDiseaseTrends, getRiskStratification, detectOutbreak } from '../../utils/api'
import StatCard from '../../components/StatCard'
import LoadingSpinner from '../../components/LoadingSpinner'

const DISEASE_COLORS = ['#06b6d4', '#22c55e', '#f59e0b', '#ef4444', '#a78bfa', '#f472b6', '#34d399', '#60a5fa']
const PIE_COLORS = ['#22c55e', '#f59e0b', '#ef4444']
const ttStyle = { backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#e2e8f0', fontSize: '11px' }

export default function Population() {
  const { data: overview, loading } = useApi(() => getPopulationOverview() as any)
  const { data: trends } = useApi(() => getDiseaseTrends() as any)
  const { data: riskStrat } = useApi(() => getRiskStratification() as any)

  // Outbreak detection
  const [obDisease, setObDisease] = useState('')
  const [obCases, setObCases] = useState('')
  const [obBaseline, setObBaseline] = useState('')
  const [obResult, setObResult] = useState<any>(null)
  const [obLoading, setObLoading] = useState(false)

  const ov = overview as any
  const rs = riskStrat as any
  const td = trends as any

  if (loading) return <LoadingSpinner />

  // Build disease trend chart
  let trendChartData: any[] = []
  if (td?.months && td?.diseases) {
    trendChartData = td.months.map((month: string, i: number) => {
      const row: any = { month }
      Object.entries(td.diseases).forEach(([disease, data]: [string, any]) => {
        row[disease] = data.monthly_cases[i] ?? 0
      })
      return row
    })
  }

  const riskPieData = rs ? [
    { name: 'Low Risk', value: rs.low_risk?.count ?? 0 },
    { name: 'Moderate', value: rs.moderate_risk?.count ?? 0 },
    { name: 'High Risk', value: rs.high_risk?.count ?? 0 },
  ] : []

  async function runOutbreak() {
    setObLoading(true); setObResult(null)
    try {
      const res = await detectOutbreak({ disease: obDisease, recent_cases: Number(obCases), baseline: Number(obBaseline) })
      const raw = (res.data as any).result ?? ''
      try {
        const match = raw.match(/\{[\s\S]+\}/)
        setObResult(match ? JSON.parse(match[0]) : { raw })
      } catch {
        setObResult({ raw })
      }
    } catch (e: any) { setObResult({ error: e.message }) }
    setObLoading(false)
  }

  const ALERT_COLORS: Record<string, string> = { Green: 'emerald', Yellow: 'amber', Orange: 'amber', Red: 'red' }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">Population Health</h1>
        <p className="text-slate-500 text-sm mt-0.5">Disease trends, risk stratification, and outbreak detection</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Patients" value={ov?.total_patients ?? '—'} icon={<Users className="h-5 w-5" />} color="cyan" />
        <StatCard title="Chronic Disease" value={ov?.chronic_disease_patients ?? '—'} subtitle="HTN, DM, COPD, Asthma" icon={<TrendingDown className="h-5 w-5" />} color="amber" />
        <StatCard title="High Readmission" value={ov?.high_readmission_risk ?? '—'} subtitle="Risk >50%" icon={<AlertTriangle className="h-5 w-5" />} color="red" />
        <StatCard title="Diseases Tracked" value={Object.keys(td?.diseases ?? {}).length} icon={<Globe className="h-5 w-5" />} color="blue" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          {/* Disease Trend */}
          {trendChartData.length > 0 && (
            <div className="card p-4">
              <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Disease Prevalence — Monthly Trends</h4>
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={trendChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="month" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} />
                  <Tooltip contentStyle={ttStyle} />
                  <Legend wrapperStyle={{ color: '#94a3b8', fontSize: 10 }} />
                  {Object.keys(td?.diseases ?? {}).map((disease, i) => (
                    <Line key={disease} type="monotone" dataKey={disease} stroke={DISEASE_COLORS[i % DISEASE_COLORS.length]} strokeWidth={1.5} dot={false} />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Disease stats table */}
          {td?.diseases && (
            <div className="card overflow-hidden">
              <div className="card-header"><h3 className="text-sm font-semibold text-slate-200">Disease Statistics</h3></div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="table-head">
                    {['Disease', 'Total Cases', 'Avg Age', 'Mortality Rate', 'Readmission Rate'].map((h) => (
                      <th key={h} className="px-4 py-3 text-left">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(td.diseases).map(([name, d]: [string, any]) => (
                    <tr key={name} className="table-row">
                      <td className="px-4 py-3 text-slate-200 font-medium">{name}</td>
                      <td className="px-4 py-3 text-cyan-400 font-semibold">{d.total_cases}</td>
                      <td className="px-4 py-3 text-slate-400">{d.avg_age}y</td>
                      <td className="px-4 py-3">
                        <span className={`text-sm font-semibold ${d.mortality_rate > 0.1 ? 'text-red-400' : d.mortality_rate > 0.05 ? 'text-amber-400' : 'text-emerald-400'}`}>
                          {(d.mortality_rate * 100).toFixed(1)}%
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-sm ${d.readmission_rate > 0.2 ? 'text-amber-400' : 'text-slate-400'}`}>
                          {(d.readmission_rate * 100).toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="space-y-4">
          {/* Risk Stratification */}
          <div className="card p-4">
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Risk Stratification</h4>
            {riskPieData.some(d => d.value > 0) ? (
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={riskPieData} dataKey="value" cx="50%" cy="50%" outerRadius={70}
                  label={({ name, percent }) => `${name.split(' ')[0]}: ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                  {riskPieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i]} />)}
                </Pie>
                <Tooltip contentStyle={ttStyle} />
              </PieChart>
            </ResponsiveContainer>
            ) : <div className="h-[180px] flex items-center justify-center text-slate-600 text-sm">Loading…</div>}
            <div className="grid grid-cols-3 gap-2 mt-2">
              {riskPieData.map(({ name, value }, i) => (
                <div key={name} className="text-center">
                  <p className="text-lg font-bold" style={{ color: PIE_COLORS[i] }}>{value}</p>
                  <p className="text-[10px] text-slate-500">{name}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Outbreak Detection */}
          <div className="card p-4">
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle className="h-4 w-4 text-amber-400" />
              <h4 className="text-sm font-semibold text-slate-200">Outbreak Detection</h4>
            </div>
            <div className="space-y-2">
              <input className="input text-xs" placeholder="Disease name" value={obDisease} onChange={(e) => setObDisease(e.target.value)} />
              <div className="grid grid-cols-2 gap-2">
                <input className="input text-xs" placeholder="Recent cases (30d)" value={obCases} onChange={(e) => setObCases(e.target.value)} />
                <input className="input text-xs" placeholder="Baseline avg" value={obBaseline} onChange={(e) => setObBaseline(e.target.value)} />
              </div>
              <button onClick={runOutbreak} disabled={!obDisease || obLoading} className="btn-primary w-full disabled:opacity-50 flex items-center justify-center gap-2 text-xs">
                {obLoading ? <><Loader className="h-3.5 w-3.5 animate-spin" /> Analyzing…</> : 'Detect Outbreak Risk'}
              </button>
              {obResult && !obResult.error && !obResult.raw && (
                <div className={`rounded-xl p-3 border bg-${ALERT_COLORS[obResult.alert_level] ?? 'slate'}-500/10 border-${ALERT_COLORS[obResult.alert_level] ?? 'slate'}-500/30`}>
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-sm font-bold text-slate-200">Alert: {obResult.alert_level}</p>
                    <p className="text-xs text-slate-400">{(obResult.outbreak_probability * 100).toFixed(0)}% probability</p>
                  </div>
                  <p className="text-xs text-slate-400">{obResult.recommendation}</p>
                  {obResult.investigation_needed && (
                    <p className="text-xs text-amber-400 mt-1 font-medium">⚠ Investigation Required</p>
                  )}
                </div>
              )}
              {obResult?.error && <p className="text-xs text-red-400">{obResult.error}</p>}
              {obResult?.raw && <p className="text-xs text-slate-400">{obResult.raw}</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
