import { useState, useRef } from 'react'
import { FileText, Upload, Loader, Sparkles, ClipboardList, X, AlertTriangle } from 'lucide-react'
import api from '../../utils/api'

const DOC_TYPES = [
  'Discharge Summary',
  'Radiology Report',
  'Pathology Report',
  'Operative Note',
  'Consultation Note',
  'Lab Report',
  'Referral Letter',
  'Insurance Document',
  'Clinical Trial Protocol',
  'Other Medical Document',
]

const SAMPLES: Record<string, string> = {
  'Discharge Summary': `DISCHARGE SUMMARY
Patient: John D., 67M  |  MRN: 12345  |  Admit: 2024-01-10  |  Discharge: 2024-01-14

ADMITTING DIAGNOSIS: Acute decompensated heart failure

HOSPITAL COURSE:
Patient presented with 3-day history of progressive dyspnea and bilateral leg edema. BNP on admission 2,840 pg/mL. CXR showed pulmonary vascular congestion. Echo confirmed EF 25%, severe LV dysfunction. Started on IV furosemide 80mg BID with good diuretic response (-3.2L over 48hrs). Metoprolol uptitrated to 50mg BID. Lisinopril 10mg daily added. Cardiology consulted, recommended outpatient ICD evaluation.

DISCHARGE MEDICATIONS:
- Furosemide 40mg PO daily
- Metoprolol succinate 50mg PO daily
- Lisinopril 10mg PO daily
- Spironolactone 25mg PO daily
- Aspirin 81mg PO daily

FOLLOW UP: Cardiology in 1 week, PCP in 2 weeks. Daily weights, restrict fluid to 1.5L/day, low-sodium diet.`,

  'Radiology Report': `RADIOLOGY REPORT
Exam: CT Chest with contrast  |  Date: 2024-01-15  |  Ordering MD: Dr. Smith

CLINICAL INDICATION: Cough, hemoptysis, weight loss x3 months

FINDINGS:
There is a 2.3 x 1.8 cm spiculated mass in the right upper lobe with associated pleural tethering. Multiple enlarged mediastinal lymph nodes are noted, largest measuring 1.4 cm in the right paratracheal region. No pleural effusion. No pericardial effusion. Liver and adrenals appear unremarkable on the included images.

IMPRESSION:
1. Spiculated right upper lobe mass highly suspicious for primary lung malignancy. Recommend PET-CT and tissue sampling.
2. Mediastinal lymphadenopathy — cannot exclude nodal metastatic disease.
3. Clinical correlation and multidisciplinary tumor board discussion recommended.`,
}

export default function DocSummarizer() {
  const [content, setContent] = useState('')
  const [docType, setDocType] = useState(DOC_TYPES[0])
  const [summary, setSummary] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [fileName, setFileName] = useState<string | null>(null)
  const [extracting, setExtracting] = useState(false)
  const [history, setHistory] = useState<{ docType: string; preview: string; summary: string }[]>([])
  const fileRef = useRef<HTMLInputElement>(null)

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setFileName(file.name)
    const ext = file.name.split('.').pop()?.toLowerCase()

    if (ext === 'txt') {
      const reader = new FileReader()
      reader.onload = (ev) => setContent(ev.target?.result as string)
      reader.readAsText(file)
      return
    }

    setExtracting(true)
    setContent('')
    try {
      const form = new FormData()
      form.append('file', file)
      const res = await api.post('/api/clinical/extract-text', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      setContent(res.data.text)
    } catch (e: any) {
      setFileName(null)
      alert(e.response?.data?.detail ?? e.message)
    }
    setExtracting(false)
  }

  async function runSummary() {
    if (!content.trim()) return
    setLoading(true)
    setSummary(null)
    try {
      const res = await api.post('/api/clinical/summarize-document', {
        content,
        doc_type: docType,
      })
      const s = res.data.summary
      setSummary(s)
      setHistory((prev) => [
        { docType, preview: content.slice(0, 80) + '…', summary: s },
        ...prev.slice(0, 4),
      ])
    } catch (e: any) {
      setSummary(`Error: ${e.message}`)
    }
    setLoading(false)
  }

  function loadSample() {
    const sample = SAMPLES[docType] ?? SAMPLES['Discharge Summary']
    setContent(sample)
    setFileName(null)
  }

  function clear() {
    setContent('')
    setSummary(null)
    setFileName(null)
    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
          <FileText className="h-6 w-6 text-purple-400" />
          Document Summarizer
        </h1>
        <p className="text-slate-500 text-sm mt-0.5">
          Upload or paste any medical document — discharge summaries, radiology reports, lab results — and get a structured AI summary
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Input panel */}
        <div className="lg:col-span-2 space-y-4">
          <div className="card p-5 space-y-4">
            {/* Document type + actions */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex-1 min-w-48">
                <label className="block text-xs text-slate-400 mb-1">Document Type</label>
                <select className="select w-full" value={docType} onChange={(e) => setDocType(e.target.value)}>
                  {DOC_TYPES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div className="flex items-end gap-2 pb-0.5">
                <button
                  onClick={() => fileRef.current?.click()}
                  disabled={extracting}
                  className="flex items-center gap-2 px-3 py-2 text-sm text-slate-300 bg-slate-700 hover:bg-slate-600 rounded-lg transition-colors disabled:opacity-50"
                >
                  {extracting ? <Loader className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  {extracting ? 'Extracting…' : 'Upload File'}
                </button>
                <input ref={fileRef} type="file" accept=".txt,.pdf,.docx" className="hidden" onChange={handleFile} />
                <button
                  onClick={loadSample}
                  className="flex items-center gap-2 px-3 py-2 text-sm text-slate-300 bg-slate-700 hover:bg-slate-600 rounded-lg transition-colors"
                >
                  <ClipboardList className="h-4 w-4" />
                  Load Sample
                </button>
                {content && (
                  <button onClick={clear} className="p-2 text-slate-500 hover:text-red-400 hover:bg-slate-700 rounded-lg transition-colors">
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {fileName && (
              <div className="flex items-center gap-2 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-2">
                <FileText className="h-3.5 w-3.5" />
                {fileName} loaded
              </div>
            )}

            {/* Text area */}
            <textarea
              className="input resize-none font-mono text-xs"
              rows={14}
              placeholder={`Paste your ${docType.toLowerCase()} here, upload a PDF/DOCX/TXT file, or click "Load Sample" to try an example…`}
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />

            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500">{content.length} characters</span>
              <button
                onClick={runSummary}
                disabled={!content.trim() || loading || extracting}
                className="btn-primary flex items-center gap-2 disabled:opacity-50"
              >
                {loading
                  ? <><Loader className="h-4 w-4 animate-spin" /> Analyzing…</>
                  : <><Sparkles className="h-4 w-4" /> Summarize Document</>}
              </button>
            </div>
          </div>

          {/* Summary output */}
          {loading && (
            <div className="card p-5 flex items-center gap-3 text-slate-400 text-sm">
              <Loader className="h-5 w-5 animate-spin text-purple-400" />
              MediMind AI is analyzing your document…
            </div>
          )}

          {summary && !loading && (
            <div className="card p-5">
              <div className="flex items-center gap-2 mb-4">
                <Sparkles className="h-4 w-4 text-purple-400" />
                <h3 className="text-sm font-semibold text-slate-200">AI Summary — {docType}</h3>
                <span className="badge-cyan ml-auto">Groq LLaMA</span>
              </div>
              <div className="text-sm text-slate-300 whitespace-pre-wrap leading-relaxed bg-slate-800/50 rounded-xl p-4 border border-slate-700">
                {summary}
              </div>
              {summary.toLowerCase().includes('critical') || summary.toLowerCase().includes('urgent') || summary.toLowerCase().includes('immediate') ? (
                <div className="mt-3 flex items-center gap-2 text-xs text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2">
                  <AlertTriangle className="h-3.5 w-3.5 flex-shrink-0" />
                  This document contains items that may require urgent attention
                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <div className="card p-4">
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">What gets extracted</h4>
            <ul className="space-y-2 text-xs text-slate-400">
              {[
                ['Document Overview', 'text-cyan-400'],
                ['Key Findings & Diagnoses', 'text-emerald-400'],
                ['Medications', 'text-blue-400'],
                ['Lab Values & Test Results', 'text-amber-400'],
                ['Procedures & Interventions', 'text-purple-400'],
                ['Follow-up Actions', 'text-cyan-400'],
                ['Critical Alerts', 'text-red-400'],
              ].map(([label, color]) => (
                <li key={label} className="flex items-center gap-2">
                  <span className={`w-1.5 h-1.5 rounded-full ${color} bg-current flex-shrink-0`} />
                  {label}
                </li>
              ))}
            </ul>
          </div>

          <div className="card p-4">
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Supported Documents</h4>
            <ul className="space-y-1 text-xs text-slate-500">
              {DOC_TYPES.map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <FileText className="h-3 w-3 text-slate-600" />
                  {t}
                </li>
              ))}
            </ul>
          </div>

          {/* Recent summaries */}
          {history.length > 0 && (
            <div className="card p-4">
              <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Recent Summaries</h4>
              <div className="space-y-2">
                {history.map((h, i) => (
                  <button
                    key={i}
                    onClick={() => setSummary(h.summary)}
                    className="w-full text-left bg-slate-700/50 hover:bg-slate-700 rounded-lg p-2.5 transition-colors"
                  >
                    <p className="text-xs font-medium text-slate-300">{h.docType}</p>
                    <p className="text-[10px] text-slate-500 mt-0.5 truncate">{h.preview}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
