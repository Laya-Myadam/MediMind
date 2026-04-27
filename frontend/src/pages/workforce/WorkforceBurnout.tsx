import { useState, useEffect } from 'react'
import { Users, AlertTriangle, TrendingUp, TrendingDown, Minus, Activity, Moon, Heart, Zap, Loader, ChevronRight, Brain } from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  LineChart, Line, CartesianGrid, Cell
} from 'recharts'
import { useApi } from '../../hooks/useApi'
import { getWorkforceOverview, getStaffRisk, getWearableData, burnoutAssess } from '../../utils/api'

const ttStyle = { backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#e2e8f0', fontSize: '11px' }

const RISK_COLOR: Record<string, string> = {
  Critical: 'text-red-400',
  High: 'text-orange-400',
  Medium: 'text-amber-400',
  Low: 'text-emerald-400',
}

const RISK_BG: Record<string, string> = {
  Critical: 'bg-red-500/10 border-red-500/30',
  High: 'bg-orange-500/10 border-orange-500/30',
  Medium: 'bg-amber-500/10 border-amber-500/30',
  Low: 'bg-emerald-500/10 border-emerald-500/30',
}

const SCORE_COLOR = (s: number) =>
  s >= 75 ? '#f87171' : s >= 55 ? '#fb923c' : s >= 35 ? '#fbbf24' : '#34d399'

const URGENCY_COLOR: Record<string, string> = {
  Immediate: 'text-red-400 bg-red-500/10 border-red-500/30',
  'This Week': 'text-orange-400 bg-orange-500/10 border-orange-500/30',
  'This Month': 'text-amber-400 bg-amber-500/10 border-amber-500/30',
}

function ScoreBar({ score }: { score: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-slate-700 rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${score}%`, backgroundColor: SCORE_COLOR(score) }} />
      </div>
      <span className="text-xs font-bold w-6 text-right" style={{ color: SCORE_COLOR(score) }}>{score}</span>
    </div>
  )
}

function TrendIcon({ trend }: { trend: string }) {
  if (trend === 'Deteriorating') return <TrendingDown className="h-3.5 w-3.5 text-red-400" />
  if (trend === 'Improving') return <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
  return <Minus className="h-3.5 w-3.5 text-slate-400" />
}

export default function WorkforceBurnout() {
  const overview = useApi(getWorkforceOverview)
  const [deptFilter, setDeptFilter] = useState('')
  const [riskFilter, setRiskFilter] = useState('')
  const [staffData, setStaffData] = useState<any[]>([])
  const [staffLoading, setStaffLoading] = useState(true)
  const [selected, setSelected] = useState<any>(null)
  const [wearable, setWearable] = useState<any>(null)
  const [wearableLoading, setWearableLoading] = useState(false)
  const [assessment, setAssessment] = useState<any>(null)
  const [assessLoading, setAssessLoading] = useState(false)

  useEffect(() => {
    setStaffLoading(true)
    const params: Record<string, string> = {}
    if (deptFilter) params.department = deptFilter
    if (riskFilter) params.risk_level = riskFilter
    getStaffRisk(params)
      .then(r => setStaffData(r.data?.data ?? []))
      .finally(() => setStaffLoading(false))
  }, [deptFilter, riskFilter])

  async function selectClinician(s: any) {
    setSelected(s)
    setAssessment(null)
    setWearableLoading(true)
    try {
      const r = await getWearableData(s.id)
      setWearable(r.data)
    } catch { setWearable(null) }
    setWearableLoading(false)
  }

  async function runAssessment() {
    if (!selected) return
    setAssessLoading(true)
    setAssessment(null)
    try {
      const r = await burnoutAssess(selected)
      setAssessment(r.data?.assessment)
    } catch { setAssessment({ summary: 'Assessment failed. Please try again.' }) }
    setAssessLoading(false)
  }

  const ov = overview.data
  const heatmap = ov?.dept_heatmap ?? []
  const depts = [...new Set(staffData.map((s: any) => s.department))]

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
          <Brain className="h-6 w-6 text-violet-400" />
          Clinician Burnout & Workforce Retention
        </h1>
        <p className="text-slate-500 text-sm mt-0.5">
          Predictive burnout risk — early warning flags including over-performance patterns, wearable biometrics, and AI-driven interventions
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Avg Burnout Score', value: ov?.avg_burnout_score ?? '—',
            sub: 'Across all staff', icon: Activity, color: 'text-violet-400',
          },
          {
            label: 'Critical Risk', value: ov?.critical_count ?? '—',
            sub: 'Immediate intervention', icon: AlertTriangle, color: 'text-red-400',
          },
          {
            label: 'High Risk', value: ov?.high_risk_count ?? '—',
            sub: 'Action this week', icon: TrendingDown, color: 'text-orange-400',
          },
          {
            label: 'Over-Performers', value: ov?.over_performer_count ?? '—',
            sub: 'Masking burnout signals', icon: Zap, color: 'text-amber-400',
          },
        ].map(({ label, value, sub, icon: Icon, color }) => (
          <div key={label} className="card p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-slate-500">{label}</p>
                <p className={`text-2xl font-bold mt-1 ${color}`}>{value}</p>
                <p className="text-xs text-slate-600 mt-0.5">{sub}</p>
              </div>
              <Icon className={`h-5 w-5 ${color} opacity-60`} />
            </div>
          </div>
        ))}
      </div>

      {/* Over-performer callout */}
      <div className="card p-4 border border-amber-500/20 bg-amber-500/5">
        <div className="flex items-start gap-3">
          <Zap className="h-4 w-4 text-amber-400 mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-amber-300">The Over-Performer Paradox</p>
            <p className="text-xs text-slate-400 mt-1">
              In high-stakes environments like Emergency Medicine and ICU, clinicians experiencing burnout often
              <span className="text-amber-300 font-medium"> increase output rather than decrease it</span> — working longer hours,
              skipping PTO, and reporting high wellness scores. These individuals are flagged above even when their self-reported
              check-in looks healthy, because the combination of over-hours + zero rest + positive self-report is itself a warning signal.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Department Heatmap */}
        <div className="card overflow-hidden">
          <div className="card-header">
            <h3 className="text-sm font-semibold text-slate-200">Department Risk Heatmap</h3>
            <p className="text-xs text-slate-500 mt-0.5">Average burnout score by department</p>
          </div>
          <div className="p-4">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={heatmap} layout="vertical" margin={{ left: 8, right: 32 }}>
                <XAxis type="number" domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 10 }} />
                <YAxis type="category" dataKey="department" tick={{ fill: '#94a3b8', fontSize: 11 }} width={96} />
                <Tooltip contentStyle={ttStyle} formatter={(v: any) => [`${v}/100`, 'Avg Score']} />
                <Bar dataKey="avg_burnout" radius={[0, 4, 4, 0]}>
                  {heatmap.map((entry: any) => (
                    <Cell key={entry.department} fill={SCORE_COLOR(entry.avg_burnout)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <div className="mt-3 space-y-1.5">
              {heatmap.slice(0, 3).map((d: any) => (
                <div key={d.department} className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">{d.department}</span>
                  <div className="flex items-center gap-2">
                    {d.critical > 0 && <span className="text-red-400">{d.critical} critical</span>}
                    <span className="text-slate-500">{d.count} staff</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Staff Risk Table */}
        <div className="lg:col-span-2 card overflow-hidden">
          <div className="card-header flex items-center justify-between flex-wrap gap-2">
            <h3 className="text-sm font-semibold text-slate-200">Clinician Risk Index</h3>
            <div className="flex gap-2 flex-wrap">
              <select className="input text-xs py-1 px-2 h-7" value={deptFilter} onChange={e => setDeptFilter(e.target.value)}>
                <option value="">All Departments</option>
                {['Emergency', 'ICU', 'Oncology', 'Psychiatry', 'General Medicine', 'Cardiology', 'Neurology', 'Pediatrics', 'Orthopedics', 'Radiology'].map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
              <select className="input text-xs py-1 px-2 h-7" value={riskFilter} onChange={e => setRiskFilter(e.target.value)}>
                <option value="">All Risk Levels</option>
                {['Critical', 'High', 'Medium', 'Low'].map(r => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="overflow-auto max-h-72">
            {staffLoading ? (
              <div className="flex items-center justify-center h-32 gap-2 text-slate-500">
                <Loader className="h-4 w-4 animate-spin" /> Loading…
              </div>
            ) : (
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-slate-800/90">
                  <tr className="text-slate-500 text-left">
                    <th className="px-3 py-2 font-medium">Clinician</th>
                    <th className="px-3 py-2 font-medium">Dept</th>
                    <th className="px-3 py-2 font-medium w-32">Burnout Score</th>
                    <th className="px-3 py-2 font-medium">Retention Risk</th>
                    <th className="px-3 py-2 font-medium">Trend</th>
                    <th className="px-3 py-2 font-medium">Flags</th>
                    <th className="px-3 py-2 font-medium"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/50">
                  {staffData.map((s: any) => (
                    <tr key={s.id}
                      onClick={() => selectClinician(s)}
                      className={`hover:bg-slate-700/30 cursor-pointer transition-colors ${selected?.id === s.id ? 'bg-violet-500/10' : ''}`}>
                      <td className="px-3 py-2">
                        <p className="text-slate-200 font-medium">{s.name}</p>
                        <p className="text-slate-500">{s.role}</p>
                      </td>
                      <td className="px-3 py-2 text-slate-400">{s.department}</td>
                      <td className="px-3 py-2 w-32"><ScoreBar score={s.burnout_score} /></td>
                      <td className="px-3 py-2">
                        <span className={`px-1.5 py-0.5 rounded text-xs border ${RISK_BG[s.retention_risk]}`}>
                          <span className={RISK_COLOR[s.retention_risk]}>{s.retention_risk}</span>
                        </span>
                      </td>
                      <td className="px-3 py-2"><TrendIcon trend={s.trend} /></td>
                      <td className="px-3 py-2">
                        {s.over_performer && (
                          <span className="text-xs px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-amber-400">
                            Over-Performer
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-slate-600">
                        <ChevronRight className="h-3.5 w-3.5" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* Clinician Detail Panel */}
      {selected && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Profile + Metrics */}
          <div className="space-y-4">
            <div className={`card p-4 border ${RISK_BG[selected.retention_risk]}`}>
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-100">{selected.name}</h3>
                  <p className="text-xs text-slate-400">{selected.role} · {selected.department}</p>
                  <p className="text-xs text-slate-500">{selected.shift} shift · {selected.years_experience}y exp</p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold" style={{ color: SCORE_COLOR(selected.burnout_score) }}>{selected.burnout_score}</p>
                  <p className="text-xs text-slate-500">/ 100</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {[
                  { label: 'Hours (7d)', value: `${selected.hours_7d}h`, warn: selected.hours_7d > 56 },
                  { label: 'Hours (30d)', value: `${selected.hours_30d}h`, warn: selected.hours_30d > 200 },
                  { label: 'Overtime Shifts', value: selected.overtime_shifts, warn: selected.overtime_shifts > 4 },
                  { label: 'PTO (90d)', value: `${selected.pto_days}d`, warn: selected.pto_days === 0 },
                  { label: 'Check-in', value: `${selected.checkin_score}/10`, warn: selected.checkin_score < 5 },
                  { label: 'Trend', value: selected.trend, warn: selected.trend === 'Deteriorating' },
                ].map(({ label, value, warn }) => (
                  <div key={label} className="flex justify-between">
                    <span className="text-slate-500">{label}</span>
                    <span className={warn ? 'text-red-400 font-medium' : 'text-slate-300'}>{value}</span>
                  </div>
                ))}
              </div>
              {selected.over_performer && (
                <div className="mt-3 p-2 rounded bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300">
                  <Zap className="h-3 w-3 inline mr-1" />
                  Over-performer flag — high output + no PTO + positive check-in
                </div>
              )}
            </div>

            {/* 30-day trend sparkline */}
            <div className="card p-4">
              <p className="text-xs font-semibold text-slate-400 mb-2">30-Day Burnout Trend</p>
              <ResponsiveContainer width="100%" height={60}>
                <LineChart data={selected.history_30d.map((v: number, i: number) => ({ day: i + 1, score: v }))}>
                  <Line type="monotone" dataKey="score" dot={false} strokeWidth={1.5}
                    stroke={SCORE_COLOR(selected.burnout_score)} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <button
              onClick={runAssessment}
              disabled={assessLoading}
              className="w-full btn-primary flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {assessLoading ? <Loader className="h-4 w-4 animate-spin" /> : <Brain className="h-4 w-4" />}
              {assessLoading ? 'Generating AI Assessment…' : 'Run AI Intervention Assessment'}
            </button>
          </div>

          {/* Wearable Data */}
          <div className="space-y-4">
            <div className="card p-4">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Biometric Signals</p>
              {wearableLoading ? (
                <div className="flex items-center justify-center h-24 gap-2 text-slate-500">
                  <Loader className="h-4 w-4 animate-spin" />
                </div>
              ) : wearable ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { label: 'HRV', value: `${wearable.current.hrv}ms`, icon: Heart, warn: wearable.current.hrv < 40, sub: 'Normal >50ms' },
                      { label: 'Resting HR', value: `${wearable.current.resting_hr}bpm`, icon: Activity, warn: wearable.current.resting_hr > 80, sub: 'Normal <80' },
                      { label: 'Sleep', value: `${wearable.current.sleep_hours}h`, icon: Moon, warn: wearable.current.sleep_hours < 6, sub: 'Target 7-9h' },
                    ].map(({ label, value, icon: Icon, warn, sub }) => (
                      <div key={label} className={`rounded-lg p-2 text-center border ${warn ? 'bg-red-500/10 border-red-500/20' : 'bg-slate-800 border-slate-700'}`}>
                        <Icon className={`h-4 w-4 mx-auto mb-1 ${warn ? 'text-red-400' : 'text-cyan-400'}`} />
                        <p className={`text-sm font-bold ${warn ? 'text-red-400' : 'text-slate-200'}`}>{value}</p>
                        <p className="text-xs text-slate-500">{label}</p>
                        <p className="text-xs text-slate-600 mt-0.5">{sub}</p>
                      </div>
                    ))}
                  </div>

                  {/* HRV trend */}
                  <div>
                    <p className="text-xs text-slate-500 mb-1.5">HRV — 7 Day Trend</p>
                    <ResponsiveContainer width="100%" height={55}>
                      <LineChart data={wearable.hrv_trend}>
                        <XAxis dataKey="day" tick={{ fill: '#475569', fontSize: 9 }} />
                        <Line type="monotone" dataKey="hrv" dot={false} strokeWidth={1.5} stroke="#818cf8" />
                        <Tooltip contentStyle={ttStyle} formatter={(v: any) => [`${v}ms`, 'HRV']} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Sleep trend */}
                  <div>
                    <p className="text-xs text-slate-500 mb-1.5">Sleep Hours — 7 Day Trend</p>
                    <ResponsiveContainer width="100%" height={55}>
                      <LineChart data={wearable.sleep_trend}>
                        <XAxis dataKey="day" tick={{ fill: '#475569', fontSize: 9 }} />
                        <Line type="monotone" dataKey="sleep" dot={false} strokeWidth={1.5} stroke="#34d399" />
                        <Tooltip contentStyle={ttStyle} formatter={(v: any) => [`${v}h`, 'Sleep']} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-600 text-center py-6">No wearable data available</p>
              )}
            </div>
          </div>

          {/* AI Assessment */}
          <div className="card overflow-hidden">
            <div className="card-header">
              <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
                <Brain className="h-4 w-4 text-violet-400" />
                AI Intervention Assessment
              </h3>
            </div>
            <div className="p-4">
              {!assessment && !assessLoading && (
                <div className="text-center py-8 text-slate-600">
                  <Brain className="h-8 w-8 mx-auto mb-2 opacity-30" />
                  <p className="text-sm">Click "Run AI Intervention Assessment" to generate personalized recommendations</p>
                </div>
              )}
              {assessLoading && (
                <div className="flex items-center justify-center h-32 gap-2 text-slate-400">
                  <Loader className="h-5 w-5 animate-spin text-violet-400" /> Analyzing clinician profile…
                </div>
              )}
              {assessment && (
                <div className="space-y-4 text-xs">
                  {/* Urgency badge */}
                  {assessment.urgency && (
                    <span className={`inline-flex px-2.5 py-1 rounded-full border text-xs font-semibold ${URGENCY_COLOR[assessment.urgency] ?? 'text-slate-400'}`}>
                      {assessment.urgency}
                    </span>
                  )}

                  {/* Summary */}
                  <div>
                    <p className="text-slate-400 font-semibold mb-1">Assessment</p>
                    <p className="text-slate-300 leading-relaxed">{assessment.summary}</p>
                  </div>

                  {/* Primary concern */}
                  {assessment.primary_concern && (
                    <div className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/20">
                      <p className="text-red-400 font-semibold mb-0.5">Primary Concern</p>
                      <p className="text-slate-300">{assessment.primary_concern}</p>
                    </div>
                  )}

                  {/* Over-performer insight */}
                  {assessment.over_performer_insight && (
                    <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20">
                      <p className="text-amber-400 font-semibold mb-0.5">Over-Performer Insight</p>
                      <p className="text-slate-300">{assessment.over_performer_insight}</p>
                    </div>
                  )}

                  {/* Interventions */}
                  {assessment.interventions?.length > 0 && (
                    <div>
                      <p className="text-slate-400 font-semibold mb-1.5">Recommended Interventions</p>
                      <ul className="space-y-1.5">
                        {assessment.interventions.map((item: string, i: number) => (
                          <li key={i} className="flex items-start gap-2 text-slate-300">
                            <span className="text-violet-400 mt-0.5">•</span> {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Scheduling */}
                  {assessment.schedule_recommendations?.length > 0 && (
                    <div>
                      <p className="text-slate-400 font-semibold mb-1.5">Scheduling Changes</p>
                      <ul className="space-y-1.5">
                        {assessment.schedule_recommendations.map((item: string, i: number) => (
                          <li key={i} className="flex items-start gap-2 text-slate-300">
                            <span className="text-cyan-400 mt-0.5">•</span> {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Retention action */}
                  {assessment.retention_action && (
                    <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                      <p className="text-emerald-400 font-semibold mb-0.5">Retention Action</p>
                      <p className="text-slate-300">{assessment.retention_action}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
