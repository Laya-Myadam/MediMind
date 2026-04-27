import { useState, useEffect } from 'react'
import { BookOpen, Leaf, Users, Loader, Sparkles, Send, AlertTriangle, Heart, Sun, Moon } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import api from '../../utils/api'

type Tab = 'journal' | 'mindfulness' | 'caregiver'

const ttStyle = { backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#e2e8f0', fontSize: '11px' }

const SENTIMENT_COLOR: Record<string, string> = {
  Positive: 'text-emerald-400',
  Neutral: 'text-blue-400',
  Negative: 'text-red-400',
  Mixed: 'text-amber-400',
}

const CAREGIVER_Q = [
  { key: 'exhaustion', label: 'I feel physically and emotionally exhausted from caregiving' },
  { key: 'isolation', label: 'I feel isolated or cut off from friends and family' },
  { key: 'resentment', label: 'I sometimes feel resentful about my caregiving responsibilities' },
  { key: 'neglect_self', label: 'I am neglecting my own health and personal needs' },
  { key: 'overwhelmed', label: 'I feel overwhelmed and unable to cope' },
  { key: 'hopeless', label: 'I feel hopeless about the future' },
  { key: 'support', label: 'I feel I have adequate support from others' },
]

const WELLNESS_GOALS = ['Reduce anxiety', 'Better sleep', 'More energy', 'Emotional balance', 'Mindfulness', 'Stress management']

export default function Wellness() {
  const [tab, setTab] = useState<Tab>('journal')

  // Journal
  const [journalText, setJournalText] = useState('')
  const [journalLoading, setJournalLoading] = useState(false)
  const [journalAnalysis, setJournalAnalysis] = useState<any>(null)
  const [journalHistory, setJournalHistory] = useState<any[]>([])

  // Mindfulness
  const [selectedGoals, setSelectedGoals] = useState<string[]>([])
  const [moodAvg, setMoodAvg] = useState(5)
  const [anxietyAvg, setAnxietyAvg] = useState(5)
  const [sleepAvg, setSleepAvg] = useState(7)
  const [mindPlan, setMindPlan] = useState<string | null>(null)
  const [mindLoading, setMindLoading] = useState(false)

  // Caregiver
  const [careRole, setCareRole] = useState('Family caregiver')
  const [careRecipient, setCareRecipient] = useState('parent with dementia')
  const [careAnswers, setCareAnswers] = useState<Record<string, string>>({})
  const [careResult, setCareResult] = useState<any>(null)
  const [careLoading, setCareLoading] = useState(false)

  useEffect(() => {
    const saved = localStorage.getItem('medimind_journal')
    if (saved) setJournalHistory(JSON.parse(saved))

    const moods = localStorage.getItem('medimind_mood_entries')
    if (moods) {
      const entries = JSON.parse(moods)
      if (entries.length > 0) {
        const avg = (key: string) => entries.slice(0, 7).reduce((s: number, e: any) => s + (e[key] ?? 5), 0) / Math.min(entries.length, 7)
        setMoodAvg(Math.round(avg('mood')))
        setAnxietyAvg(Math.round(avg('anxiety')))
        setSleepAvg(Math.round(avg('sleep_hours')))
      }
    }
  }, [])

  async function analyzeJournal() {
    if (!journalText.trim()) return
    setJournalLoading(true); setJournalAnalysis(null)
    try {
      const historySummary = journalHistory.slice(0, 3).map(e => `${e.date}: ${e.sentiment} — ${e.themes?.join(', ')}`).join('\n')
      const res = await api.post('/api/wellness/journal-analyze', { entry: journalText, history_summary: historySummary })
      const analysis = res.data.analysis
      setJournalAnalysis(analysis)
      const entry = { date: new Date().toISOString().slice(0, 10), text: journalText.slice(0, 100) + '…', ...analysis }
      const updated = [entry, ...journalHistory].slice(0, 20)
      setJournalHistory(updated)
      localStorage.setItem('medimind_journal', JSON.stringify(updated))
      setJournalText('')
    } catch (e: any) { setJournalAnalysis({ error: e.message }) }
    setJournalLoading(false)
  }

  async function getMindPlan() {
    setMindLoading(true); setMindPlan(null)
    try {
      const res = await api.post('/api/wellness/mindfulness-plan', {
        mood_avg: moodAvg, anxiety_avg: anxietyAvg, sleep_avg: sleepAvg, goals: selectedGoals,
      })
      setMindPlan(res.data.plan)
    } catch (e: any) { setMindPlan(e.message) }
    setMindLoading(false)
  }

  async function runCareAssess() {
    setCareLoading(true); setCareResult(null)
    try {
      const res = await api.post('/api/wellness/caregiver-assess', {
        responses: careAnswers, role: careRole, care_recipient: careRecipient,
      })
      setCareResult(res.data.assessment)
    } catch (e: any) { setCareResult({ error: e.message }) }
    setCareLoading(false)
  }

  const sentimentChartData = [...journalHistory].reverse().map((e, i) => ({
    entry: i + 1,
    score: typeof e.sentiment_score === 'number' ? e.sentiment_score * 5 + 5 : 5,
    sentiment: e.sentiment,
  }))

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
          <Leaf className="h-6 w-6 text-emerald-400" />
          Wellness Hub
        </h1>
        <p className="text-slate-500 text-sm mt-0.5">AI journaling with sentiment analysis, personalized mindfulness programs, and caregiver support</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-800/50 p-1 rounded-xl w-fit">
        {([
          { id: 'journal', label: 'AI Journal', icon: <BookOpen className="h-4 w-4" /> },
          { id: 'mindfulness', label: 'Mindfulness', icon: <Leaf className="h-4 w-4" /> },
          { id: 'caregiver', label: 'Caregiver Support', icon: <Users className="h-4 w-4" /> },
        ] as { id: Tab; label: string; icon: React.ReactNode }[]).map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === t.id ? 'bg-slate-700 text-slate-100 shadow' : 'text-slate-500 hover:text-slate-300'}`}>
            {t.icon}{t.label}
          </button>
        ))}
      </div>

      {/* ── AI JOURNAL ── */}
      {tab === 'journal' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div className="card p-5 space-y-3">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-purple-400" />
                <h3 className="text-sm font-semibold text-slate-200">Today's Journal Entry</h3>
              </div>
              <p className="text-xs text-slate-500">Write freely — AI will analyze your emotional tone, identify themes, and offer a supportive reflection.</p>
              <textarea className="input resize-none" rows={8}
                placeholder="How are you feeling today? What's on your mind?&#10;&#10;There are no right or wrong answers — this is your safe space to express yourself..."
                value={journalText} onChange={(e) => setJournalText(e.target.value)} />
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-600">{journalText.length} characters</span>
                <button onClick={analyzeJournal} disabled={!journalText.trim() || journalLoading}
                  className="btn-primary flex items-center gap-2 disabled:opacity-50">
                  {journalLoading ? <><Loader className="h-4 w-4 animate-spin" /> Analyzing…</> : <><Send className="h-4 w-4" /> Analyze & Save</>}
                </button>
              </div>
            </div>

            {journalAnalysis && !journalAnalysis.error && (
              <div className="card p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-200">AI Reflection</h3>
                  <span className={`text-sm font-bold ${SENTIMENT_COLOR[journalAnalysis.sentiment] ?? 'text-slate-400'}`}>
                    {journalAnalysis.sentiment}
                  </span>
                </div>

                {journalAnalysis.crisis_flag && (
                  <div className="flex items-center gap-2 text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
                    <AlertTriangle className="h-3.5 w-3.5 flex-shrink-0" />
                    Your entry contains language that suggests distress. Please reach out to a mental health professional or crisis line.
                  </div>
                )}

                <div className="bg-gradient-to-br from-purple-500/10 to-slate-800/50 rounded-xl p-4 border border-purple-500/20">
                  <p className="text-sm text-slate-200 italic leading-relaxed">"{journalAnalysis.reflection}"</p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {journalAnalysis.emotions?.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-slate-400 mb-2">Emotions detected</p>
                      <div className="flex flex-wrap gap-1.5">
                        {journalAnalysis.emotions.map((e: string) => (
                          <span key={e} className="text-xs px-2 py-0.5 rounded-full bg-purple-500/15 border border-purple-500/20 text-purple-300">{e}</span>
                        ))}
                      </div>
                    </div>
                  )}
                  {journalAnalysis.themes?.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-slate-400 mb-2">Themes</p>
                      <div className="flex flex-wrap gap-1.5">
                        {journalAnalysis.themes.map((t: string) => (
                          <span key={t} className="text-xs px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-500/20 text-cyan-300">{t}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {journalAnalysis.strengths?.length > 0 && (
                  <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-3">
                    <p className="text-xs font-semibold text-emerald-400 mb-1.5 flex items-center gap-1"><Heart className="h-3 w-3" /> Strengths observed</p>
                    {journalAnalysis.strengths.map((s: string, i: number) => <p key={i} className="text-xs text-emerald-300">• {s}</p>)}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="space-y-4">
            {sentimentChartData.length >= 2 && (
              <div className="card p-4">
                <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Sentiment Trend</h4>
                <ResponsiveContainer width="100%" height={140}>
                  <LineChart data={sentimentChartData}>
                    <XAxis dataKey="entry" tick={{ fill: '#64748b', fontSize: 9 }} />
                    <YAxis domain={[0, 10]} tick={{ fill: '#64748b', fontSize: 9 }} />
                    <Tooltip contentStyle={ttStyle} />
                    <Line type="monotone" dataKey="score" stroke="#a78bfa" strokeWidth={2} dot={false} name="Mood Score" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}

            <div className="card overflow-hidden">
              <div className="card-header"><h3 className="text-sm font-semibold text-slate-200">Journal History</h3></div>
              <div className="divide-y divide-slate-700/50 max-h-80 overflow-y-auto">
                {journalHistory.length === 0 && <p className="text-xs text-slate-600 p-4 text-center">No entries yet</p>}
                {journalHistory.map((e, i) => (
                  <div key={i} className="px-4 py-3">
                    <div className="flex justify-between items-start mb-1">
                      <p className="text-xs text-slate-500">{e.date}</p>
                      <span className={`text-xs font-medium ${SENTIMENT_COLOR[e.sentiment] ?? 'text-slate-400'}`}>{e.sentiment}</span>
                    </div>
                    <p className="text-xs text-slate-400 truncate">{e.text}</p>
                    {e.themes?.length > 0 && (
                      <div className="flex gap-1 mt-1">
                        {e.themes.slice(0, 2).map((t: string) => (
                          <span key={t} className="text-[10px] px-1.5 py-0.5 rounded bg-slate-700 text-slate-500">{t}</span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── MINDFULNESS ── */}
      {tab === 'mindfulness' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="card p-5 space-y-4 h-fit">
            <div className="flex items-center gap-2">
              <Sun className="h-4 w-4 text-amber-400" />
              <h3 className="text-sm font-semibold text-slate-200">Your Wellness Profile</h3>
            </div>
            <p className="text-xs text-slate-500">Auto-filled from your mood tracker. Adjust as needed.</p>
            {[
              { label: 'Average Mood', value: moodAvg, set: setMoodAvg, color: 'accent-cyan-500' },
              { label: 'Average Anxiety', value: anxietyAvg, set: setAnxietyAvg, color: 'accent-red-500' },
              { label: 'Avg Sleep (hours)', value: sleepAvg, set: setSleepAvg, color: 'accent-purple-500', max: 12 },
            ].map(({ label, value, set, color, max }) => (
              <div key={label}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-400">{label}</span>
                  <span className="text-slate-300 font-semibold">{value}{max ? 'h' : '/10'}</span>
                </div>
                <input type="range" min={1} max={max ?? 10} value={value} onChange={(e) => set(Number(e.target.value))} className={`w-full ${color}`} />
              </div>
            ))}
            <div>
              <p className="text-xs text-slate-400 mb-2">Wellness Goals</p>
              <div className="flex flex-wrap gap-1.5">
                {WELLNESS_GOALS.map((g) => (
                  <button key={g} onClick={() => setSelectedGoals((prev) => prev.includes(g) ? prev.filter(x => x !== g) : [...prev, g])}
                    className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${selectedGoals.includes(g) ? 'bg-emerald-500/20 border-emerald-500/30 text-emerald-300' : 'border-slate-700 text-slate-500 hover:border-slate-500'}`}>
                    {g}
                  </button>
                ))}
              </div>
            </div>
            <button onClick={getMindPlan} disabled={mindLoading} className="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-50">
              {mindLoading ? <><Loader className="h-4 w-4 animate-spin" /> Generating…</> : <><Sparkles className="h-4 w-4" /> Generate My Plan</>}
            </button>
          </div>

          <div className="lg:col-span-2">
            {mindLoading && (
              <div className="card flex items-center justify-center h-48 gap-2 text-slate-400">
                <Loader className="h-5 w-5 animate-spin text-emerald-400" />
                <span className="text-sm">Creating your personalized 7-day wellness program…</span>
              </div>
            )}
            {mindPlan && !mindLoading && (
              <div className="card p-5">
                <div className="flex items-center gap-2 mb-4">
                  <Moon className="h-4 w-4 text-emerald-400" />
                  <h3 className="text-sm font-semibold text-slate-200">Your Personalized 7-Day Mindfulness Program</h3>
                  <span className="badge-cyan ml-auto">Groq AI</span>
                </div>
                <div className="text-sm text-slate-300 whitespace-pre-wrap leading-relaxed bg-slate-800/50 rounded-xl p-4 border border-slate-700 max-h-[500px] overflow-y-auto">
                  {mindPlan}
                </div>
              </div>
            )}
            {!mindPlan && !mindLoading && (
              <div className="card flex items-center justify-center h-64">
                <div className="text-center text-slate-600">
                  <Leaf className="h-10 w-10 mx-auto mb-3 opacity-30" />
                  <p className="text-sm">Set your wellness profile and click "Generate My Plan"</p>
                  <p className="text-xs mt-1">Get a personalized 7-day mindfulness and self-care program</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── CAREGIVER ── */}
      {tab === 'caregiver' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-cyan-400" />
              <h3 className="text-sm font-semibold text-slate-200">Caregiver Burnout Assessment</h3>
            </div>
            <p className="text-xs text-slate-500">You give so much — this assessment helps identify how you're coping and what support you might need.</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Your role</label>
                <input className="input text-sm" value={careRole} onChange={(e) => setCareRole(e.target.value)} />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Caring for</label>
                <input className="input text-sm" value={careRecipient} onChange={(e) => setCareRecipient(e.target.value)} />
              </div>
            </div>
            {CAREGIVER_Q.map((q) => (
              <div key={q.key} className="bg-slate-800/50 rounded-xl p-3 space-y-2">
                <p className="text-xs text-slate-300">{q.label}</p>
                <div className="grid grid-cols-4 gap-1.5">
                  {['Never', 'Sometimes', 'Often', 'Always'].map((opt) => (
                    <button key={opt} onClick={() => setCareAnswers((prev) => ({ ...prev, [q.key]: opt }))}
                      className={`text-[10px] py-1.5 rounded-lg border transition-colors ${careAnswers[q.key] === opt ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300' : 'border-slate-700 text-slate-500 hover:border-slate-500'}`}>
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            <button onClick={runCareAssess} disabled={careLoading} className="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-50">
              {careLoading ? <><Loader className="h-4 w-4 animate-spin" /> Assessing…</> : <><Heart className="h-4 w-4" /> Get Support Assessment</>}
            </button>
          </div>

          <div className="space-y-4">
            {careResult && !careResult.error && (
              <>
                <div className={`card p-4 border ${careResult.burnout_level === 'Severe' ? 'border-red-500/30 bg-red-500/5' : careResult.burnout_level === 'High' ? 'border-orange-500/30 bg-orange-500/5' : careResult.burnout_level === 'Moderate' ? 'border-amber-500/30 bg-amber-500/5' : 'border-emerald-500/30 bg-emerald-500/5'}`}>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-semibold text-slate-200">Burnout Level</p>
                    <span className={`text-xl font-black ${careResult.burnout_level === 'Severe' ? 'text-red-400' : careResult.burnout_level === 'High' ? 'text-orange-400' : careResult.burnout_level === 'Moderate' ? 'text-amber-400' : 'text-emerald-400'}`}>
                      {careResult.burnout_level}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 italic leading-relaxed">"{careResult.message}"</p>
                </div>

                {careResult.immediate_recommendations?.length > 0 && (
                  <div className="card p-4">
                    <p className="text-xs font-semibold text-cyan-400 mb-2 flex items-center gap-1"><Sparkles className="h-3.5 w-3.5" /> Recommendations</p>
                    {careResult.immediate_recommendations.map((r: string, i: number) => (
                      <p key={i} className="text-xs text-slate-300 mb-1">• {r}</p>
                    ))}
                  </div>
                )}

                {careResult.resources?.length > 0 && (
                  <div className="card p-4">
                    <p className="text-xs font-semibold text-emerald-400 mb-2 flex items-center gap-1"><Heart className="h-3.5 w-3.5" /> Support Resources</p>
                    {careResult.resources.map((r: any, i: number) => (
                      <div key={i} className="mb-2">
                        <p className="text-xs text-slate-200 font-medium">{r.name}</p>
                        <p className="text-xs text-slate-500">{r.description}</p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  {careResult.key_stressors?.length > 0 && (
                    <div className="card p-3">
                      <p className="text-xs font-semibold text-red-400 mb-2">Key Stressors</p>
                      {careResult.key_stressors.map((s: string, i: number) => <p key={i} className="text-xs text-slate-400">• {s}</p>)}
                    </div>
                  )}
                  {careResult.strengths?.length > 0 && (
                    <div className="card p-3">
                      <p className="text-xs font-semibold text-emerald-400 mb-2">Your Strengths</p>
                      {careResult.strengths.map((s: string, i: number) => <p key={i} className="text-xs text-slate-400">• {s}</p>)}
                    </div>
                  )}
                </div>
              </>
            )}
            {!careResult && (
              <div className="card flex items-center justify-center h-64">
                <div className="text-center text-slate-600">
                  <Users className="h-10 w-10 mx-auto mb-3 opacity-30" />
                  <p className="text-sm">Complete the assessment to receive personalized support</p>
                  <p className="text-xs mt-1 text-slate-700">You deserve care too</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
