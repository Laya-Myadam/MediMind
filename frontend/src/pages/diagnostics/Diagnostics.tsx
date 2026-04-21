import { useState } from 'react'
import { Stethoscope, Brain, Loader, Code, AlertTriangle, CheckCircle, Lightbulb } from 'lucide-react'
import { symptomCheck, suggestICD, interpretLab, checkDrugInteraction } from '../../utils/api'

function Panel({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="card">
      <div className="card-header flex items-center gap-2">
        {icon}
        <h3 className="text-sm font-semibold text-slate-200">{title}</h3>
      </div>
      <div className="p-5">{children}</div>
    </div>
  )
}

function ResultBox({ content, loading }: { content: string | null; loading: boolean }) {
  if (loading) return (
    <div className="flex items-center gap-2 text-slate-400 text-sm py-4">
      <Loader className="h-4 w-4 animate-spin text-cyan-400" />
      Consulting Groq AI…
    </div>
  )
  if (!content) return null
  return (
    <div className="mt-3 bg-slate-700/50 border border-slate-600 rounded-xl p-4 text-sm text-slate-300 whitespace-pre-wrap leading-relaxed">
      {content}
    </div>
  )
}

function tryParseJSON(raw: string) {
  try {
    const match = raw.match(/\{[\s\S]+\}/)
    return match ? JSON.parse(match[0]) : null
  } catch { return null }
}

export default function Diagnostics() {
  // Symptom Checker
  const [symptoms, setSymptoms] = useState('')
  const [age, setAge] = useState('')
  const [gender, setGender] = useState('male')
  const [history, setHistory] = useState('')
  const [symptomResult, setSymptomResult] = useState<any>(null)
  const [symptomLoading, setSymptomLoading] = useState(false)

  // ICD
  const [icdDesc, setIcdDesc] = useState('')
  const [icdResult, setIcdResult] = useState<string | null>(null)
  const [icdLoading, setIcdLoading] = useState(false)

  // Lab Interpret
  const [labTest, setLabTest] = useState('')
  const [labValue, setLabValue] = useState('')
  const [labUnit, setLabUnit] = useState('')
  const [labMin, setLabMin] = useState('')
  const [labMax, setLabMax] = useState('')
  const [labResult, setLabResult] = useState<string | null>(null)
  const [labLoading, setLabLoading] = useState(false)

  // Drug Interaction
  const [drugs, setDrugs] = useState('')
  const [drugResult, setDrugResult] = useState<string | null>(null)
  const [drugLoading, setDrugLoading] = useState(false)

  async function runSymptomCheck() {
    setSymptomLoading(true); setSymptomResult(null)
    try {
      const res = await symptomCheck({ symptoms, age, gender, history })
      const raw = (res.data as any).result ?? ''
      try { setSymptomResult(tryParseJSON(raw) ?? raw) } catch { setSymptomResult(raw) }
    } catch (e: any) { setSymptomResult(e.message) }
    setSymptomLoading(false)
  }

  async function runICD() {
    setIcdLoading(true); setIcdResult(null)
    try {
      const res = await suggestICD({ description: icdDesc })
      setIcdResult(JSON.stringify((res.data as any).codes, null, 2))
    } catch (e: any) { setIcdResult(e.message) }
    setIcdLoading(false)
  }

  async function runLabInterpret() {
    setLabLoading(true); setLabResult(null)
    try {
      const res = await interpretLab({ test_name: labTest, value: labValue, unit: labUnit, ref_min: labMin, ref_max: labMax })
      setLabResult((res.data as any).interpretation)
    } catch (e: any) { setLabResult(e.message) }
    setLabLoading(false)
  }

  async function runDrugCheck() {
    setDrugLoading(true); setDrugResult(null)
    try {
      const list = drugs.split(',').map((s) => s.trim()).filter(Boolean)
      const res = await checkDrugInteraction(list)
      setDrugResult((res.data as any).analysis)
    } catch (e: any) { setDrugResult(e.message) }
    setDrugLoading(false)
  }

  const parsedSymptom = typeof symptomResult === 'object' ? symptomResult : null

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">Diagnostics & AI Assistance</h1>
        <p className="text-slate-500 text-sm mt-0.5">Groq-powered clinical decision tools — symptom checker, differential diagnosis, ICD coding</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Symptom Checker */}
        <Panel title="Symptom Checker & Differential Diagnosis" icon={<Stethoscope className="h-4 w-4 text-cyan-400" />}>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Age</label>
                <input className="input" placeholder="e.g. 45" value={age} onChange={(e) => setAge(e.target.value)} />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Gender</label>
                <select className="select w-full" value={gender} onChange={(e) => setGender(e.target.value)}>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Symptoms *</label>
              <textarea className="input resize-none" rows={3} placeholder="Describe symptoms: e.g. chest pain radiating to left arm, sweating, shortness of breath for 2 hours" value={symptoms} onChange={(e) => setSymptoms(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Medical History</label>
              <input className="input" placeholder="e.g. Hypertension, diabetes" value={history} onChange={(e) => setHistory(e.target.value)} />
            </div>
            <button onClick={runSymptomCheck} disabled={!symptoms || symptomLoading} className="btn-primary w-full disabled:opacity-50 flex items-center justify-center gap-2">
              {symptomLoading ? <><Loader className="h-4 w-4 animate-spin" /> Analyzing…</> : <><Brain className="h-4 w-4" /> Run Differential Diagnosis</>}
            </button>

            {symptomLoading && <ResultBox content={null} loading={true} />}

            {parsedSymptom && (
              <div className="space-y-3 mt-2">
                <div className="bg-slate-700/50 rounded-xl p-4 border border-slate-600">
                  <div className="flex items-center gap-2 mb-2">
                    <CheckCircle className="h-4 w-4 text-cyan-400" />
                    <p className="text-sm font-semibold text-slate-200">Primary: {parsedSymptom.primary_diagnosis}</p>
                    <span className={`badge-${parsedSymptom.urgency === 'Emergency' ? 'red' : parsedSymptom.urgency === 'Urgent' ? 'amber' : 'green'}`}>{parsedSymptom.urgency}</span>
                  </div>
                </div>

                {parsedSymptom.differentials && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Differentials</p>
                    {parsedSymptom.differentials.map((d: any, i: number) => (
                      <div key={i} className="flex items-start gap-3 bg-slate-700/30 rounded-lg p-3">
                        <span className={`badge-${d.probability === 'High' ? 'red' : d.probability === 'Medium' ? 'amber' : 'slate'} flex-shrink-0 mt-0.5`}>{d.probability}</span>
                        <div>
                          <p className="text-sm text-slate-200 font-medium">{d.diagnosis}</p>
                          <p className="text-xs text-slate-500 mt-0.5">{d.rationale}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {parsedSymptom.red_flags?.length > 0 && (
                  <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3">
                    <p className="text-xs font-semibold text-red-400 mb-1 flex items-center gap-1"><AlertTriangle className="h-3.5 w-3.5" /> Red Flags</p>
                    {parsedSymptom.red_flags.map((f: string, i: number) => <p key={i} className="text-xs text-red-300">• {f}</p>)}
                  </div>
                )}

                {parsedSymptom.recommended_tests?.length > 0 && (
                  <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3">
                    <p className="text-xs font-semibold text-blue-400 mb-1 flex items-center gap-1"><Lightbulb className="h-3.5 w-3.5" /> Recommended Tests</p>
                    {parsedSymptom.recommended_tests.map((t: string, i: number) => <p key={i} className="text-xs text-blue-300">• {t}</p>)}
                  </div>
                )}
              </div>
            )}
            {!parsedSymptom && !symptomLoading && symptomResult && (
              <ResultBox content={typeof symptomResult === 'string' ? symptomResult : JSON.stringify(symptomResult, null, 2)} loading={false} />
            )}
          </div>
        </Panel>

        <div className="space-y-6">
          {/* ICD-10 Coding */}
          <Panel title="ICD-10 Code Suggestion" icon={<Code className="h-4 w-4 text-purple-400" />}>
            <div className="space-y-3">
              <textarea className="input resize-none" rows={3} placeholder="Describe clinical condition: e.g. type 2 diabetes with peripheral neuropathy" value={icdDesc} onChange={(e) => setIcdDesc(e.target.value)} />
              <button onClick={runICD} disabled={!icdDesc || icdLoading} className="btn-primary disabled:opacity-50 flex items-center gap-2">
                {icdLoading ? <><Loader className="h-4 w-4 animate-spin" /> Coding…</> : 'Suggest ICD-10 Codes'}
              </button>
              <ResultBox content={icdResult} loading={icdLoading} />
            </div>
          </Panel>

          {/* Lab Interpretation */}
          <Panel title="Lab Result Interpretation" icon={<Brain className="h-4 w-4 text-emerald-400" />}>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <input className="input" placeholder="Test name e.g. HbA1c" value={labTest} onChange={(e) => setLabTest(e.target.value)} />
                <input className="input" placeholder="Value e.g. 8.2" value={labValue} onChange={(e) => setLabValue(e.target.value)} />
                <input className="input" placeholder="Unit e.g. %" value={labUnit} onChange={(e) => setLabUnit(e.target.value)} />
                <input className="input" placeholder="Ref: min-max e.g. 4-5.7" value={`${labMin}${labMin && labMax ? '-' : ''}${labMax}`} onChange={(e) => { const [mn, mx] = e.target.value.split('-'); setLabMin(mn ?? ''); setLabMax(mx ?? '') }} />
              </div>
              <button onClick={runLabInterpret} disabled={!labTest || !labValue || labLoading} className="btn-primary disabled:opacity-50 flex items-center gap-2">
                {labLoading ? <><Loader className="h-4 w-4 animate-spin" /> Interpreting…</> : 'Interpret Result'}
              </button>
              <ResultBox content={labResult} loading={labLoading} />
            </div>
          </Panel>

          {/* Drug Interaction */}
          <Panel title="Drug Interaction Checker" icon={<AlertTriangle className="h-4 w-4 text-amber-400" />}>
            <div className="space-y-3">
              <input className="input" placeholder="Enter drugs separated by commas e.g. Warfarin, Aspirin, Ibuprofen" value={drugs} onChange={(e) => setDrugs(e.target.value)} />
              <button onClick={runDrugCheck} disabled={!drugs || drugLoading} className="btn-primary disabled:opacity-50 flex items-center gap-2">
                {drugLoading ? <><Loader className="h-4 w-4 animate-spin" /> Checking…</> : 'Check Interactions'}
              </button>
              <ResultBox content={drugResult} loading={drugLoading} />
            </div>
          </Panel>
        </div>
      </div>
    </div>
  )
}
