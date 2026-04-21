import { useState } from 'react'
import { Activity, Wind, AlertTriangle, Heart, Loader, TrendingUp } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { useApi } from '../../hooks/useApi'
import { getICUPatients, getICUStats, getICUTrends, checkDeterioration } from '../../utils/api'
import StatCard from '../../components/StatCard'
import LoadingSpinner from '../../components/LoadingSpinner'

const ttStyle = { backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#e2e8f0', fontSize: '11px' }

function VitalBadge({ label, value, unit, warn, critical }: { label: string; value: number; unit: string; warn: number; critical: number }) {
  const color = value >= critical ? 'text-red-400 bg-red-500/10 border-red-500/20' :
    value >= warn ? 'text-amber-400 bg-amber-500/10 border-amber-500/20' :
    'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
  return (
    <div className={`border rounded-lg px-3 py-2 text-center ${color}`}>
      <p className="text-[10px] text-slate-500">{label}</p>
      <p className="text-base font-bold">{value}</p>
      <p className="text-[10px] opacity-70">{unit}</p>
    </div>
  )
}

export default function ICU() {
  const { data: patients, loading } = useApi(() => getICUPatients() as any)
  const { data: stats } = useApi(() => getICUStats() as any)
  const [selected, setSelected] = useState<string | null>(null)
  const { data: trends } = useApi(() => selected ? getICUTrends(selected) as any : Promise.resolve({ data: null }), [selected])

  // AI Deterioration
  const [detHistory, setDetHistory] = useState('')
  const [detLoading, setDetLoading] = useState(false)
  const [detResult, setDetResult] = useState<any>(null)

  const st = stats as any
  const patList = (patients as any[]) ?? []
  const selectedPt = patList.find((p) => p.patient_id === selected)

  async function runDeterioration() {
    if (!selectedPt) return
    setDetLoading(true); setDetResult(null)
    try {
      const res = await checkDeterioration({ vitals: selectedPt.vitals, history: detHistory })
      const raw = (res.data as any).analysis ?? ''
      try {
        const match = raw.match(/\{[\s\S]+\}/)
        setDetResult(match ? JSON.parse(match[0]) : { raw })
      } catch { setDetResult({ raw }) }
    } catch (e: any) { setDetResult({ error: e.message }) }
    setDetLoading(false)
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">ICU Monitoring</h1>
        <p className="text-slate-500 text-sm mt-0.5">Live critical care vitals, NEWS2 scoring, and AI deterioration alerts</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="ICU Patients" value={st?.total_icu_patients ?? '—'} icon={<Activity className="h-5 w-5" />} color="cyan" />
        <StatCard title="On Ventilator" value={st?.on_ventilator ?? '—'} icon={<Wind className="h-5 w-5" />} color="blue" />
        <StatCard title="Critical (NEWS2 ≥7)" value={st?.critical ?? '—'} icon={<AlertTriangle className="h-5 w-5" />} color="red" />
        <StatCard title="High Sepsis Risk" value={st?.high_sepsis_risk ?? '—'} subtitle="Risk >60%" icon={<Heart className="h-5 w-5" />} color="amber" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Patient List */}
        <div className="xl:col-span-1 card overflow-hidden">
          <div className="card-header"><h3 className="text-sm font-semibold text-slate-200">ICU Patients</h3></div>
          {loading ? <LoadingSpinner size="sm" /> : (
            <div className="divide-y divide-slate-700 overflow-y-auto max-h-[600px]">
              {patList.map((pt) => {
                const news2 = pt.vitals?.news2_score ?? 0
                const riskColor = news2 >= 7 ? 'text-red-400' : news2 >= 5 ? 'text-amber-400' : 'text-emerald-400'
                return (
                  <button
                    key={pt.patient_id}
                    onClick={() => setSelected(selected === pt.patient_id ? null : pt.patient_id)}
                    className={`w-full text-left px-4 py-3 transition-colors hover:bg-slate-700/50 ${selected === pt.patient_id ? 'bg-cyan-500/10 border-l-2 border-cyan-500' : ''}`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-200">{pt.name}</p>
                        <p className="text-xs text-slate-500">{pt.patient_id} · {pt.age}y · {pt.diagnosis}</p>
                      </div>
                      <div className="text-right">
                        <p className={`text-lg font-bold ${riskColor}`}>{news2}</p>
                        <p className="text-[10px] text-slate-500">NEWS2</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${pt.risk_level === 'Critical' ? 'bg-red-500/20 text-red-400' : pt.risk_level === 'High' ? 'bg-amber-500/20 text-amber-400' : 'bg-blue-500/20 text-blue-400'}`}>
                        {pt.risk_level}
                      </span>
                      {pt.vitals?.ventilator && <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400">Ventilated</span>}
                      <span className="text-[10px] text-amber-400">Sepsis {(pt.vitals?.sepsis_risk * 100).toFixed(0)}%</span>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Detail Panel */}
        <div className="xl:col-span-2 space-y-4">
          {selectedPt ? (
            <>
              {/* Vital Signs Grid */}
              <div className="card p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-semibold text-slate-200">{selectedPt.name} — Live Vitals</h4>
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-xs text-emerald-400">Live</span>
                  </div>
                </div>
                <div className="grid grid-cols-4 md:grid-cols-6 gap-2">
                  <VitalBadge label="HR" value={selectedPt.vitals?.heart_rate} unit="bpm" warn={100} critical={130} />
                  <VitalBadge label="SBP" value={selectedPt.vitals?.systolic_bp} unit="mmHg" warn={90} critical={60} />
                  <VitalBadge label="SpO2" value={selectedPt.vitals?.spo2} unit="%" warn={94} critical={88} />
                  <VitalBadge label="Temp" value={selectedPt.vitals?.temperature} unit="°F" warn={100.4} critical={103} />
                  <VitalBadge label="RR" value={selectedPt.vitals?.respiratory_rate} unit="/min" warn={20} critical={25} />
                  <VitalBadge label="EtCO2" value={selectedPt.vitals?.etco2} unit="mmHg" warn={45} critical={50} />
                </div>
                {selectedPt.vitals?.ventilator && (
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-2.5">
                      <p className="text-xs text-blue-400">FiO2: {(selectedPt.vitals?.fio2 * 100).toFixed(0)}%</p>
                      <p className="text-xs text-blue-400">PEEP: {selectedPt.vitals?.peep} cmH2O</p>
                    </div>
                    <div className={`border rounded-lg p-2.5 ${selectedPt.vitals?.sepsis_risk > 0.6 ? 'bg-red-500/10 border-red-500/20' : 'bg-slate-700/50 border-slate-600'}`}>
                      <p className="text-xs text-slate-400">Sepsis Risk</p>
                      <p className={`text-base font-bold ${selectedPt.vitals?.sepsis_risk > 0.6 ? 'text-red-400' : 'text-slate-300'}`}>
                        {(selectedPt.vitals?.sepsis_risk * 100).toFixed(0)}%
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Trend Chart */}
              {(trends as any)?.records?.length > 0 && (
                <div className="card p-4">
                  <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">24h Vitals Trend</h4>
                  <ResponsiveContainer width="100%" height={200}>
                    <LineChart data={((trends as any).records ?? []).slice(-24)}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                      <XAxis dataKey="timestamp" tickFormatter={(v) => v.slice(11, 16)} tick={{ fill: '#64748b', fontSize: 9 }} />
                      <YAxis tick={{ fill: '#64748b', fontSize: 9 }} />
                      <Tooltip contentStyle={ttStyle} labelFormatter={(v) => v?.slice?.(0, 16)} />
                      <Line type="monotone" dataKey="heart_rate" stroke="#f87171" strokeWidth={1.5} dot={false} name="HR" />
                      <Line type="monotone" dataKey="spo2" stroke="#22d3ee" strokeWidth={1.5} dot={false} name="SpO2" />
                      <Line type="monotone" dataKey="news2_score" stroke="#f59e0b" strokeWidth={2} dot={false} name="NEWS2" />
                    </LineChart>
                  </ResponsiveContainer>
                  <div className="flex gap-4 mt-1 text-xs text-slate-500">
                    <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-red-400 inline-block" /> HR</span>
                    <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-cyan-400 inline-block" /> SpO2</span>
                    <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-amber-400 inline-block" /> NEWS2</span>
                  </div>
                </div>
              )}

              {/* AI Deterioration Alert */}
              <div className="card p-4">
                <div className="flex items-center gap-2 mb-3">
                  <TrendingUp className="h-4 w-4 text-amber-400" />
                  <h4 className="text-sm font-semibold text-slate-200">AI Deterioration Assessment</h4>
                </div>
                <textarea className="input resize-none mb-3" rows={2} placeholder="Clinical history / notes (optional)" value={detHistory} onChange={(e) => setDetHistory(e.target.value)} />
                <button onClick={runDeterioration} disabled={detLoading} className="btn-primary flex items-center gap-2 disabled:opacity-50">
                  {detLoading ? <><Loader className="h-4 w-4 animate-spin" /> Analyzing…</> : 'Run Deterioration Assessment'}
                </button>
                {detResult && !detResult.error && !detResult.raw && (
                  <div className="mt-3 space-y-2">
                    <div className={`rounded-xl p-3 border ${detResult.risk_level === 'Critical' ? 'bg-red-500/10 border-red-500/30' : detResult.risk_level === 'High' ? 'bg-amber-500/10 border-amber-500/30' : 'bg-emerald-500/10 border-emerald-500/30'}`}>
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-bold text-slate-200">Risk: {detResult.risk_level}</p>
                        <span className="text-xs text-slate-400">NEWS2: {detResult.news2_score} · Sepsis: {detResult.sepsis_likelihood}</span>
                      </div>
                    </div>
                    {detResult.concerns?.length > 0 && (
                      <div className="bg-slate-700/50 rounded-lg p-3">
                        <p className="text-xs text-slate-400 font-semibold mb-1">Concerns</p>
                        {detResult.concerns.map((c: string, i: number) => <p key={i} className="text-xs text-slate-300">• {c}</p>)}
                      </div>
                    )}
                    {detResult.interventions?.length > 0 && (
                      <div className="bg-cyan-500/10 border border-cyan-500/20 rounded-lg p-3">
                        <p className="text-xs text-cyan-400 font-semibold mb-1">Recommended Interventions</p>
                        {detResult.interventions.map((i: string, idx: number) => <p key={idx} className="text-xs text-cyan-300">• {i}</p>)}
                      </div>
                    )}
                  </div>
                )}
                {detResult?.error && <p className="text-xs text-red-400 mt-2">{detResult.error}</p>}
                {detResult?.raw && <p className="text-xs text-slate-400 mt-2">{detResult.raw}</p>}
              </div>
            </>
          ) : (
            <div className="card flex items-center justify-center h-64">
              <div className="text-center text-slate-500">
                <Activity className="h-8 w-8 mx-auto mb-2 opacity-40" />
                <p className="text-sm">Select a patient from the list to view details</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
