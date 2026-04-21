import { useState } from 'react'
import { Brain, FileText, Shield, Stethoscope, Loader, CheckCircle, AlertTriangle } from 'lucide-react'
import { useApi } from '../../hooks/useApi'
import { getClinicalStats, summarizeNotes, riskStratify, getTreatmentPlan } from '../../utils/api'
import StatCard from '../../components/StatCard'

function Panel({ title, icon, badge, children }: { title: string; icon: React.ReactNode; badge?: string; children: React.ReactNode }) {
  return (
    <div className="card">
      <div className="card-header flex items-center gap-2">
        {icon}
        <h3 className="text-sm font-semibold text-slate-200">{title}</h3>
        {badge && <span className="badge-cyan ml-auto">{badge}</span>}
      </div>
      <div className="p-5">{children}</div>
    </div>
  )
}

function AIResult({ content, loading }: { content: string | null; loading: boolean }) {
  if (loading) return (
    <div className="flex items-center gap-2 text-slate-400 text-sm py-3">
      <Loader className="h-4 w-4 animate-spin text-cyan-400" />
      Groq AI is thinking…
    </div>
  )
  if (!content) return null
  return (
    <div className="mt-3 bg-gradient-to-br from-slate-700/50 to-slate-800/50 border border-slate-600 rounded-xl p-4 text-sm text-slate-300 whitespace-pre-wrap leading-relaxed">
      {content}
    </div>
  )
}

export default function Clinical() {
  const { data: stats } = useApi(() => getClinicalStats() as any)

  // Notes summarizer
  const [notes, setNotes] = useState('')
  const [summary, setSummary] = useState<string | null>(null)
  const [summaryLoading, setSummaryLoading] = useState(false)

  // Risk stratify
  const [riskData, setRiskData] = useState('')
  const [riskResult, setRiskResult] = useState<any>(null)
  const [riskLoading, setRiskLoading] = useState(false)

  // Treatment plan
  const [diagnosis, setDiagnosis] = useState('')
  const [profile, setProfile] = useState('')
  const [treatResult, setTreatResult] = useState<string | null>(null)
  const [treatLoading, setTreatLoading] = useState(false)

  const st = stats as any

  async function runSummary() {
    setSummaryLoading(true); setSummary(null)
    try {
      const res = await summarizeNotes({ notes })
      setSummary((res.data as any).summary)
    } catch (e: any) { setSummary(e.message) }
    setSummaryLoading(false)
  }

  async function runRisk() {
    setRiskLoading(true); setRiskResult(null)
    try {
      let pd: any = {}
      try { pd = JSON.parse(riskData) } catch { pd = { description: riskData } }
      const res = await riskStratify({ patient_data: pd })
      const raw = (res.data as any).stratification ?? ''
      try {
        const match = raw.match(/\{[\s\S]+\}/)
        setRiskResult(match ? JSON.parse(match[0]) : { raw })
      } catch { setRiskResult({ raw }) }
    } catch (e: any) { setRiskResult({ error: e.message }) }
    setRiskLoading(false)
  }

  async function runTreatment() {
    setTreatLoading(true); setTreatResult(null)
    try {
      let pp: any = {}
      try { pp = JSON.parse(profile) } catch { pp = { description: profile } }
      const res = await getTreatmentPlan({ diagnosis, patient_profile: pp })
      setTreatResult((res.data as any).plan)
    } catch (e: any) { setTreatResult(e.message) }
    setTreatLoading(false)
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">Clinical Decision Support</h1>
        <p className="text-slate-500 text-sm mt-0.5">Groq LLM-powered clinical intelligence — notes summarization, risk stratification, treatment planning</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Patients" value={st?.total_patients ?? '—'} icon={<Brain className="h-5 w-5" />} color="cyan" />
        <StatCard title="High Risk" value={st?.high_risk_count ?? '—'} subtitle="Score > 0.7" icon={<AlertTriangle className="h-5 w-5" />} color="red" />
        <StatCard title="Avg Risk Score" value={`${((st?.avg_risk_score ?? 0) * 100).toFixed(0)}%`} icon={<Shield className="h-5 w-5" />} color="amber" />
        <StatCard title="High Readmission" value={st?.high_readmission_risk ?? '—'} subtitle="30-day risk > 60%" icon={<Stethoscope className="h-5 w-5" />} color="purple" />
      </div>

      {/* Top diagnoses */}
      {st?.diagnoses_breakdown && (
        <div className="card p-4">
          <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Top Diagnoses</h4>
          <div className="flex flex-wrap gap-2">
            {Object.entries(st.diagnoses_breakdown).map(([diag, count]) => (
              <div key={diag} className="flex items-center gap-2 bg-slate-700/50 border border-slate-600/50 rounded-lg px-3 py-1.5">
                <span className="text-xs font-medium text-slate-200">{diag}</span>
                <span className="text-xs font-bold text-cyan-400">{count as number}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Notes Summarizer */}
        <Panel title="Clinical Notes Summarizer" icon={<FileText className="h-4 w-4 text-cyan-400" />} badge="Groq LLaMA">
          <div className="space-y-3">
            <p className="text-xs text-slate-500">Paste clinical notes, discharge summaries, or SOAP notes for AI-generated summary</p>
            <textarea
              className="input resize-none"
              rows={6}
              placeholder="Paste clinical notes here…&#10;&#10;e.g.&#10;S: Patient presents with 3-day history of productive cough, fever of 101.2°F…&#10;O: Vitals stable. Chest X-ray shows right lower lobe consolidation…&#10;A: Community-acquired pneumonia…&#10;P: Start amoxicillin 500mg TID x 7 days…"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
            <button onClick={runSummary} disabled={!notes || summaryLoading} className="btn-primary w-full disabled:opacity-50 flex items-center justify-center gap-2">
              {summaryLoading ? <><Loader className="h-4 w-4 animate-spin" /> Summarizing…</> : <><Brain className="h-4 w-4" /> Summarize Notes</>}
            </button>
            <AIResult content={summary} loading={summaryLoading} />
          </div>
        </Panel>

        {/* Risk Stratification */}
        <Panel title="Patient Risk Stratification" icon={<Shield className="h-4 w-4 text-amber-400" />} badge="Groq LLaMA">
          <div className="space-y-3">
            <p className="text-xs text-slate-500">Enter patient data as JSON or plain text for risk scoring (mortality, fall, pressure ulcer, readmission, sepsis)</p>
            <textarea
              className="input resize-none font-mono text-xs"
              rows={6}
              placeholder={'{\n  "age": 72,\n  "diagnosis": "Heart failure",\n  "vitals": {"HR": 105, "SBP": 88},\n  "comorbidities": ["diabetes", "COPD"],\n  "labs": {"BNP": 1200}\n}'}
              value={riskData}
              onChange={(e) => setRiskData(e.target.value)}
            />
            <button onClick={runRisk} disabled={!riskData || riskLoading} className="btn-primary w-full disabled:opacity-50 flex items-center justify-center gap-2">
              {riskLoading ? <><Loader className="h-4 w-4 animate-spin" /> Stratifying…</> : <><Shield className="h-4 w-4" /> Run Risk Stratification</>}
            </button>

            {riskResult && !riskResult.error && !riskResult.raw && (
              <div className="space-y-2 mt-1">
                <div className="grid grid-cols-2 gap-2">
                  {[
                    ['30-Day Mortality', `${riskResult.mortality_30day}%`, riskResult.mortality_30day > 15 ? 'text-red-400' : riskResult.mortality_30day > 8 ? 'text-amber-400' : 'text-emerald-400'],
                    ['Readmission', `${riskResult.readmission_risk}%`, riskResult.readmission_risk > 30 ? 'text-red-400' : 'text-amber-400'],
                    ['Sepsis Risk', `${riskResult.sepsis_risk}%`, riskResult.sepsis_risk > 20 ? 'text-red-400' : 'text-slate-300'],
                    ['Fall Risk', riskResult.fall_risk ?? '—', 'text-slate-300'],
                  ].map(([label, val, color]) => (
                    <div key={label as string} className="bg-slate-700/50 rounded-lg p-2.5">
                      <p className="text-[10px] text-slate-500">{label}</p>
                      <p className={`text-lg font-bold ${color}`}>{val}</p>
                    </div>
                  ))}
                </div>
                {riskResult.recommendations?.length > 0 && (
                  <div className="bg-cyan-500/10 border border-cyan-500/20 rounded-lg p-3">
                    <p className="text-xs font-semibold text-cyan-400 mb-1.5 flex items-center gap-1"><CheckCircle className="h-3 w-3" /> Recommendations</p>
                    {riskResult.recommendations.map((r: string, i: number) => (
                      <p key={i} className="text-xs text-cyan-300">• {r}</p>
                    ))}
                  </div>
                )}
              </div>
            )}
            {riskResult?.raw && <AIResult content={riskResult.raw} loading={false} />}
            {riskResult?.error && <p className="text-xs text-red-400">{riskResult.error}</p>}
          </div>
        </Panel>
      </div>

      {/* Treatment Plan */}
      <Panel title="AI Treatment Plan Generator" icon={<Stethoscope className="h-4 w-4 text-emerald-400" />} badge="Groq LLaMA">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Diagnosis</label>
              <input className="input" placeholder="e.g. Community-acquired pneumonia, moderate severity" value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Patient Profile (JSON or text)</label>
              <textarea
                className="input resize-none font-mono text-xs"
                rows={4}
                placeholder={'{\n  "age": 55,\n  "weight": 70,\n  "allergies": ["penicillin"],\n  "comorbidities": ["hypertension"]\n}'}
                value={profile}
                onChange={(e) => setProfile(e.target.value)}
              />
            </div>
            <button onClick={runTreatment} disabled={!diagnosis || treatLoading} className="btn-primary disabled:opacity-50 flex items-center gap-2">
              {treatLoading ? <><Loader className="h-4 w-4 animate-spin" /> Generating plan…</> : <><Stethoscope className="h-4 w-4" /> Generate Treatment Plan</>}
            </button>
          </div>
          <div>
            {treatLoading && (
              <div className="flex items-center gap-2 text-slate-400 text-sm py-3">
                <Loader className="h-4 w-4 animate-spin text-cyan-400" />
                Groq AI is generating a comprehensive treatment plan…
              </div>
            )}
            {treatResult && (
              <div className="bg-gradient-to-br from-slate-700/50 to-slate-800/50 border border-slate-600 rounded-xl p-4 text-sm text-slate-300 whitespace-pre-wrap leading-relaxed max-h-80 overflow-y-auto">
                {treatResult}
              </div>
            )}
            {!treatResult && !treatLoading && (
              <div className="flex items-center justify-center h-32 text-slate-600 text-sm">
                Treatment plan will appear here
              </div>
            )}
          </div>
        </div>
      </Panel>
    </div>
  )
}
