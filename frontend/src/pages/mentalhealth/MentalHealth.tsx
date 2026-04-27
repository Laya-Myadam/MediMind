import { useState, useEffect } from 'react'
import { Brain, AlertTriangle, Heart, Smile, Loader, CheckCircle, TrendingUp, ShieldAlert, Sparkles, Plus } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import api from '../../utils/api'

const ttStyle = { backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#e2e8f0', fontSize: '11px' }

// ── PHQ-9 ─────────────────────────────────────────────────────────────────────
const PHQ9_Q = [
  'Little interest or pleasure in doing things',
  'Feeling down, depressed, or hopeless',
  'Trouble falling or staying asleep, or sleeping too much',
  'Feeling tired or having little energy',
  'Poor appetite or overeating',
  'Feeling bad about yourself — or that you are a failure',
  'Trouble concentrating on things',
  'Moving or speaking so slowly others noticed, or being fidgety/restless',
  'Thoughts that you would be better off dead, or of hurting yourself',
]

const GAD7_Q = [
  'Feeling nervous, anxious, or on edge',
  'Not being able to stop or control worrying',
  'Worrying too much about different things',
  'Trouble relaxing',
  'Being so restless that it\'s hard to sit still',
  'Becoming easily annoyed or irritable',
  'Feeling afraid, as if something awful might happen',
]

const FREQ = ['Not at all', 'Several days', 'More than half the days', 'Nearly every day']

const CRISIS_Q = [
  { key: 'wish_dead', label: 'Have you wished you were dead or wished you could go to sleep and not wake up?' },
  { key: 'self_harm_thoughts', label: 'Have you had any thoughts of killing or hurting yourself?' },
  { key: 'active_ideation', label: 'Have you been thinking about how you might do this?' },
  { key: 'intent', label: 'Have you had these thoughts and had some intention of acting on them?' },
  { key: 'plan', label: 'Have you started to work out or have you worked out the details of how to do this?' },
  { key: 'attempt', label: 'Have you ever done anything, started to do anything, or prepared to do something to end your life?' },
]

const RISK_COLORS: Record<string, string> = {
  Low: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
  Moderate: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
  High: 'text-orange-400 bg-orange-500/10 border-orange-500/30',
  Critical: 'text-red-400 bg-red-500/10 border-red-500/30',
}

function ScoreBar({ score, max, color }: { score: number; max: number; color: string }) {
  const pct = (score / max) * 100
  return (
    <div className="bg-slate-700 rounded-full h-2 mt-1">
      <div className={`h-2 rounded-full transition-all ${color}`} style={{ width: `${pct}%` }} />
    </div>
  )
}

function QuestionRow({ q, idx, value, onChange }: { q: string; idx: number; value: number; onChange: (v: number) => void }) {
  return (
    <div className="bg-slate-800/50 rounded-xl p-3 space-y-2">
      <p className="text-xs text-slate-300">{idx + 1}. {q}</p>
      <div className="grid grid-cols-4 gap-1.5">
        {FREQ.map((label, i) => (
          <button
            key={i}
            onClick={() => onChange(i)}
            className={`text-[10px] px-2 py-1.5 rounded-lg border transition-colors ${value === i ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300' : 'border-slate-700 text-slate-500 hover:border-slate-500 hover:text-slate-300'}`}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}

// ── Tabs ─────────────────────────────────────────────────────────────────────
type Tab = 'assessments' | 'crisis' | 'mood'

export default function MentalHealth() {
  const [tab, setTab] = useState<Tab>('assessments')

  // PHQ-9 state
  const [phq9, setPhq9] = useState<number[]>(Array(9).fill(-1))
  const [phq9Result, setPhq9Result] = useState<any>(null)
  const [phq9Loading, setPhq9Loading] = useState(false)

  // GAD-7 state
  const [gad7, setGad7] = useState<number[]>(Array(7).fill(-1))
  const [gad7Result, setGad7Result] = useState<any>(null)
  const [gad7Loading, setGad7Loading] = useState(false)

  // Crisis state
  const [crisisAnswers, setCrisisAnswers] = useState<Record<string, string>>({})
  const [crisisContext, setCrisisContext] = useState('')
  const [crisisResult, setCrisisResult] = useState<any>(null)
  const [crisisLoading, setCrisisLoading] = useState(false)

  // Mood tracker state
  const [moodEntries, setMoodEntries] = useState<any[]>([])
  const [mood, setMood] = useState(5)
  const [energy, setEnergy] = useState(5)
  const [anxiety, setAnxiety] = useState(5)
  const [sleep, setSleep] = useState(7)
  const [moodNote, setMoodNote] = useState('')
  const [moodInsights, setMoodInsights] = useState<string | null>(null)
  const [insightsLoading, setInsightsLoading] = useState(false)

  useEffect(() => {
    const saved = localStorage.getItem('medimind_mood_entries')
    if (saved) setMoodEntries(JSON.parse(saved))
  }, [])

  async function runPHQ9() {
    if (phq9.some((v) => v === -1)) return
    setPhq9Loading(true); setPhq9Result(null)
    try {
      const res = await api.post('/api/mental-health/phq9', { answers: phq9 })
      setPhq9Result(res.data)
    } catch (e: any) { setPhq9Result({ error: e.message }) }
    setPhq9Loading(false)
  }

  async function runGAD7() {
    if (gad7.some((v) => v === -1)) return
    setGad7Loading(true); setGad7Result(null)
    try {
      const res = await api.post('/api/mental-health/gad7', { answers: gad7 })
      setGad7Result(res.data)
    } catch (e: any) { setGad7Result({ error: e.message }) }
    setGad7Loading(false)
  }

  async function runCrisis() {
    setCrisisLoading(true); setCrisisResult(null)
    try {
      const res = await api.post('/api/mental-health/crisis-assess', {
        responses: crisisAnswers,
        context: crisisContext,
      })
      const raw = res.data.assessment
      try {
        const match = raw.match(/\{[\s\S]+\}/)
        setCrisisResult(match ? JSON.parse(match[0]) : { raw })
      } catch { setCrisisResult({ raw }) }
    } catch (e: any) { setCrisisResult({ error: e.message }) }
    setCrisisLoading(false)
  }

  function logMood() {
    const entry = {
      date: new Date().toISOString().slice(0, 10),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      mood, energy, anxiety, sleep_hours: sleep, notes: moodNote,
    }
    const updated = [entry, ...moodEntries].slice(0, 30)
    setMoodEntries(updated)
    localStorage.setItem('medimind_mood_entries', JSON.stringify(updated))
    setMoodNote('')
  }

  async function getInsights() {
    if (moodEntries.length < 2) return
    setInsightsLoading(true); setMoodInsights(null)
    try {
      const res = await api.post('/api/mental-health/mood-insights', { entries: moodEntries.slice(0, 14) })
      setMoodInsights(res.data.insights)
    } catch (e: any) { setMoodInsights(e.message) }
    setInsightsLoading(false)
  }

  const severityColor = (s: string) =>
    s === 'Minimal' ? 'text-emerald-400' : s === 'Mild' ? 'text-blue-400' : s === 'Moderate' ? 'text-amber-400' : 'text-red-400'

  const chartData = [...moodEntries].reverse().slice(-14)

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
          <Brain className="h-6 w-6 text-purple-400" />
          Mental Health & Wellness
        </h1>
        <p className="text-slate-500 text-sm mt-0.5">Compassionate AI-powered mental health assessments, crisis screening, and mood tracking</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-800/50 p-1 rounded-xl w-fit">
        {([
          { id: 'assessments', label: 'Assessments', icon: <CheckCircle className="h-4 w-4" /> },
          { id: 'crisis', label: 'Crisis Screening', icon: <ShieldAlert className="h-4 w-4" /> },
          { id: 'mood', label: 'Mood Tracker', icon: <Smile className="h-4 w-4" /> },
        ] as { id: Tab; label: string; icon: React.ReactNode }[]).map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === t.id ? 'bg-slate-700 text-slate-100 shadow' : 'text-slate-500 hover:text-slate-300'}`}
          >
            {t.icon}{t.label}
          </button>
        ))}
      </div>

      {/* ── ASSESSMENTS TAB ─────────────────────────────────────────────── */}
      {tab === 'assessments' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* PHQ-9 */}
          <div className="card">
            <div className="card-header flex items-center gap-2">
              <Heart className="h-4 w-4 text-rose-400" />
              <h3 className="text-sm font-semibold text-slate-200">PHQ-9 Depression Screening</h3>
              <span className="badge-cyan ml-auto">Over the last 2 weeks</span>
            </div>
            <div className="p-4 space-y-3">
              <p className="text-xs text-slate-500">How often have you been bothered by each problem?</p>
              {PHQ9_Q.map((q, i) => (
                <QuestionRow key={i} q={q} idx={i} value={phq9[i]} onChange={(v) => setPhq9((prev) => { const a = [...prev]; a[i] = v; return a })} />
              ))}
              {phq9[8] >= 1 && (
                <div className="flex items-center gap-2 text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
                  <AlertTriangle className="h-3.5 w-3.5 flex-shrink-0" />
                  Question 9 flagged — consider immediate crisis evaluation
                </div>
              )}
              <button
                onClick={runPHQ9}
                disabled={phq9.some((v) => v === -1) || phq9Loading}
                className="btn-primary w-full disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {phq9Loading ? <><Loader className="h-4 w-4 animate-spin" /> Scoring…</> : <><Brain className="h-4 w-4" /> Score PHQ-9</>}
              </button>
              {phq9Result && !phq9Result.error && (
                <div className="space-y-3 mt-1">
                  <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700">
                    <div className="flex items-center justify-between mb-1">
                      <p className={`text-2xl font-black ${severityColor(phq9Result.severity)}`}>{phq9Result.score}<span className="text-sm font-normal text-slate-500">/27</span></p>
                      <span className={`text-sm font-bold ${severityColor(phq9Result.severity)}`}>{phq9Result.severity}</span>
                    </div>
                    <ScoreBar score={phq9Result.score} max={27} color={`${severityColor(phq9Result.severity)} bg-current`} />
                    {phq9Result.crisis_flag && (
                      <p className="text-xs text-red-400 mt-2 flex items-center gap-1"><AlertTriangle className="h-3 w-3" /> Self-harm ideation indicated — follow crisis protocol</p>
                    )}
                  </div>
                  <div className="bg-slate-700/50 rounded-xl p-3 text-xs text-slate-300 whitespace-pre-wrap leading-relaxed border border-slate-600">
                    {phq9Result.interpretation}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* GAD-7 */}
          <div className="card">
            <div className="card-header flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-amber-400" />
              <h3 className="text-sm font-semibold text-slate-200">GAD-7 Anxiety Screening</h3>
              <span className="badge-cyan ml-auto">Over the last 2 weeks</span>
            </div>
            <div className="p-4 space-y-3">
              <p className="text-xs text-slate-500">How often have you been bothered by each problem?</p>
              {GAD7_Q.map((q, i) => (
                <QuestionRow key={i} q={q} idx={i} value={gad7[i]} onChange={(v) => setGad7((prev) => { const a = [...prev]; a[i] = v; return a })} />
              ))}
              <button
                onClick={runGAD7}
                disabled={gad7.some((v) => v === -1) || gad7Loading}
                className="btn-primary w-full disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {gad7Loading ? <><Loader className="h-4 w-4 animate-spin" /> Scoring…</> : <><Brain className="h-4 w-4" /> Score GAD-7</>}
              </button>
              {gad7Result && !gad7Result.error && (
                <div className="space-y-3 mt-1">
                  <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700">
                    <div className="flex items-center justify-between mb-1">
                      <p className={`text-2xl font-black ${severityColor(gad7Result.severity)}`}>{gad7Result.score}<span className="text-sm font-normal text-slate-500">/21</span></p>
                      <span className={`text-sm font-bold ${severityColor(gad7Result.severity)}`}>{gad7Result.severity}</span>
                    </div>
                    <ScoreBar score={gad7Result.score} max={21} color={`${severityColor(gad7Result.severity)} bg-current`} />
                  </div>
                  <div className="bg-slate-700/50 rounded-xl p-3 text-xs text-slate-300 whitespace-pre-wrap leading-relaxed border border-slate-600">
                    {gad7Result.interpretation}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── CRISIS TAB ──────────────────────────────────────────────────── */}
      {tab === 'crisis' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card">
            <div className="card-header flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-red-400" />
              <h3 className="text-sm font-semibold text-slate-200">Crisis Risk Screening (C-SSRS)</h3>
            </div>
            <div className="p-4 space-y-4">
              <div className="flex items-start gap-2 text-xs text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2">
                <AlertTriangle className="h-3.5 w-3.5 flex-shrink-0 mt-0.5" />
                This tool is for clinical screening only. Always follow your institution's crisis protocol.
              </div>
              {CRISIS_Q.map((q) => (
                <div key={q.key} className="bg-slate-800/50 rounded-xl p-3 space-y-2">
                  <p className="text-xs text-slate-300">{q.label}</p>
                  <div className="flex gap-2">
                    {['Yes', 'No', 'Unknown'].map((opt) => (
                      <button
                        key={opt}
                        onClick={() => setCrisisAnswers((prev) => ({ ...prev, [q.key]: opt }))}
                        className={`flex-1 text-xs py-1.5 rounded-lg border transition-colors ${crisisAnswers[q.key] === opt
                          ? opt === 'Yes' ? 'bg-red-500/20 border-red-500/40 text-red-300'
                            : 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300'
                          : 'border-slate-700 text-slate-500 hover:border-slate-500'}`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              <div>
                <label className="block text-xs text-slate-400 mb-1">Additional clinical context</label>
                <textarea className="input resize-none" rows={2} placeholder="Recent stressors, history, support system…" value={crisisContext} onChange={(e) => setCrisisContext(e.target.value)} />
              </div>
              <button onClick={runCrisis} disabled={crisisLoading} className="btn-primary w-full disabled:opacity-50 flex items-center justify-center gap-2">
                {crisisLoading ? <><Loader className="h-4 w-4 animate-spin" /> Assessing…</> : <><ShieldAlert className="h-4 w-4" /> Run Crisis Assessment</>}
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {crisisResult && !crisisResult.error && !crisisResult.raw && (
              <>
                <div className={`card p-4 border ${RISK_COLORS[crisisResult.risk_level] ?? 'border-slate-700'}`}>
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-sm font-semibold text-slate-200">Risk Level</p>
                    <span className={`text-lg font-black ${RISK_COLORS[crisisResult.risk_level]?.split(' ')[0]}`}>{crisisResult.risk_level}</span>
                  </div>
                  <p className="text-xs text-slate-400">Ideation: {crisisResult.ideation_type}</p>
                  <p className="text-xs text-slate-400">Level of Care: {crisisResult.recommended_level_of_care}</p>
                  {crisisResult.safety_plan_needed && (
                    <p className="text-xs text-amber-400 mt-1 flex items-center gap-1"><AlertTriangle className="h-3 w-3" /> Safety plan required</p>
                  )}
                </div>
                {crisisResult.immediate_actions?.length > 0 && (
                  <div className="card p-4">
                    <p className="text-xs font-semibold text-red-400 mb-2 flex items-center gap-1"><AlertTriangle className="h-3.5 w-3.5" /> Immediate Actions</p>
                    {crisisResult.immediate_actions.map((a: string, i: number) => (
                      <p key={i} className="text-xs text-slate-300">• {a}</p>
                    ))}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3">
                  {crisisResult.protective_factors?.length > 0 && (
                    <div className="card p-3">
                      <p className="text-xs font-semibold text-emerald-400 mb-2">Protective Factors</p>
                      {crisisResult.protective_factors.map((f: string, i: number) => (
                        <p key={i} className="text-xs text-slate-400">• {f}</p>
                      ))}
                    </div>
                  )}
                  {crisisResult.risk_factors?.length > 0 && (
                    <div className="card p-3">
                      <p className="text-xs font-semibold text-red-400 mb-2">Risk Factors</p>
                      {crisisResult.risk_factors.map((f: string, i: number) => (
                        <p key={i} className="text-xs text-slate-400">• {f}</p>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
            {crisisResult?.raw && <div className="card p-4 text-xs text-slate-300 whitespace-pre-wrap">{crisisResult.raw}</div>}
            {crisisResult?.error && <p className="text-xs text-red-400">{crisisResult.error}</p>}
            {!crisisResult && (
              <div className="card flex items-center justify-center h-64">
                <div className="text-center text-slate-600">
                  <ShieldAlert className="h-8 w-8 mx-auto mb-2 opacity-40" />
                  <p className="text-sm">Complete the screening form to view risk assessment</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── MOOD TRACKER TAB ─────────────────────────────────────────────── */}
      {tab === 'mood' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Log form */}
          <div className="card p-5 space-y-4 h-fit">
            <div className="flex items-center gap-2">
              <Plus className="h-4 w-4 text-cyan-400" />
              <h3 className="text-sm font-semibold text-slate-200">Log Today's Wellness</h3>
            </div>
            {[
              { label: 'Mood', emoji: '😊', value: mood, set: setMood, color: 'bg-cyan-500' },
              { label: 'Energy', emoji: '⚡', value: energy, set: setEnergy, color: 'bg-amber-500' },
              { label: 'Anxiety', emoji: '😰', value: anxiety, set: setAnxiety, color: 'bg-red-500' },
            ].map(({ label, emoji, value, set, color }) => (
              <div key={label}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-400">{emoji} {label}</span>
                  <span className="text-slate-300 font-semibold">{value}/10</span>
                </div>
                <input type="range" min={1} max={10} value={value} onChange={(e) => set(Number(e.target.value))}
                  className="w-full accent-cyan-500" />
              </div>
            ))}
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-400">😴 Sleep Hours</span>
                <span className="text-slate-300 font-semibold">{sleep}h</span>
              </div>
              <input type="range" min={0} max={12} step={0.5} value={sleep} onChange={(e) => setSleep(Number(e.target.value))}
                className="w-full accent-purple-500" />
            </div>
            <textarea className="input resize-none text-xs" rows={2} placeholder="Optional notes — how are you feeling today?" value={moodNote} onChange={(e) => setMoodNote(e.target.value)} />
            <button onClick={logMood} className="btn-primary w-full flex items-center justify-center gap-2">
              <Plus className="h-4 w-4" /> Log Entry
            </button>
          </div>

          {/* Chart + Insights */}
          <div className="lg:col-span-2 space-y-4">
            {chartData.length >= 2 ? (
              <div className="card p-4">
                <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Wellness Trend (Last {chartData.length} entries)</h4>
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 9 }} />
                    <YAxis domain={[0, 10]} tick={{ fill: '#64748b', fontSize: 9 }} />
                    <Tooltip contentStyle={ttStyle} />
                    <Line type="monotone" dataKey="mood" stroke="#22d3ee" strokeWidth={2} dot={false} name="Mood" />
                    <Line type="monotone" dataKey="energy" stroke="#f59e0b" strokeWidth={2} dot={false} name="Energy" />
                    <Line type="monotone" dataKey="anxiety" stroke="#f87171" strokeWidth={2} dot={false} name="Anxiety" />
                    <Line type="monotone" dataKey="sleep_hours" stroke="#a78bfa" strokeWidth={1.5} dot={false} name="Sleep" />
                  </LineChart>
                </ResponsiveContainer>
                <div className="flex gap-4 mt-1 text-xs text-slate-500">
                  <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-cyan-400 inline-block" /> Mood</span>
                  <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-amber-400 inline-block" /> Energy</span>
                  <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-red-400 inline-block" /> Anxiety</span>
                  <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-purple-400 inline-block" /> Sleep</span>
                </div>
              </div>
            ) : (
              <div className="card flex items-center justify-center h-48">
                <div className="text-center text-slate-600">
                  <Smile className="h-8 w-8 mx-auto mb-2 opacity-40" />
                  <p className="text-sm">Log at least 2 entries to see your trend chart</p>
                </div>
              </div>
            )}

            {/* AI Insights */}
            <div className="card p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-purple-400" />
                  <h4 className="text-sm font-semibold text-slate-200">AI Wellness Insights</h4>
                </div>
                <button onClick={getInsights} disabled={moodEntries.length < 2 || insightsLoading} className="btn-primary text-xs py-1.5 px-3 disabled:opacity-50 flex items-center gap-1.5">
                  {insightsLoading ? <><Loader className="h-3 w-3 animate-spin" /> Analyzing…</> : <><Sparkles className="h-3 w-3" /> Get Insights</>}
                </button>
              </div>
              {moodInsights ? (
                <div className="text-xs text-slate-300 whitespace-pre-wrap leading-relaxed bg-slate-800/50 rounded-xl p-3 border border-slate-700">{moodInsights}</div>
              ) : (
                <p className="text-xs text-slate-600">Log at least 2 mood entries, then click "Get Insights" for personalized AI analysis of your wellness patterns.</p>
              )}
            </div>

            {/* Recent entries */}
            {moodEntries.length > 0 && (
              <div className="card overflow-hidden">
                <div className="card-header"><h3 className="text-sm font-semibold text-slate-200">Recent Entries</h3></div>
                <div className="divide-y divide-slate-700/50 max-h-64 overflow-y-auto">
                  {moodEntries.slice(0, 10).map((e, i) => (
                    <div key={i} className="px-4 py-2.5 flex items-center gap-4">
                      <div className="text-xs text-slate-500 w-20 flex-shrink-0">{e.date}</div>
                      <div className="flex gap-3 flex-1">
                        <span className="text-xs text-cyan-400">😊 {e.mood}</span>
                        <span className="text-xs text-amber-400">⚡ {e.energy}</span>
                        <span className="text-xs text-red-400">😰 {e.anxiety}</span>
                        <span className="text-xs text-purple-400">😴 {e.sleep_hours}h</span>
                      </div>
                      {e.notes && <p className="text-xs text-slate-500 truncate max-w-32">{e.notes}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
