import { useState, useRef } from 'react'
import { Upload, Scan, Brain, AlertCircle, CheckCircle, Loader, Eye } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import { useApi } from '../../hooks/useApi'
import { getImaging, getImagingStats, analyzeImage, zeroShotClassify } from '../../utils/api'
import StatCard from '../../components/StatCard'
import LoadingSpinner from '../../components/LoadingSpinner'
import { statusBadge } from '../../components/Badge'

const MODALITIES = ['X-Ray Chest', 'MRI Brain', 'CT Abdomen', 'ECG', 'Retinal Scan', 'Skin Lesion', 'Ultrasound Abdomen']
const CLASSIFY_CATS: Record<string, string[]> = {
  'X-Ray Chest': ['Normal', 'Pneumonia', 'Fracture', 'Pleural Effusion', 'Cardiomegaly', 'Pneumothorax'],
  'MRI Brain': ['Normal', 'Tumor', 'Stroke', 'Hemorrhage', 'White Matter Disease'],
  'CT Abdomen': ['Normal', 'Appendicitis', 'Kidney Stone', 'Liver Disease', 'Bowel Obstruction'],
  'ECG': ['Normal Sinus', 'AFib', 'ST Elevation', 'Bundle Branch Block', 'Bradycardia'],
  'Retinal Scan': ['Normal', 'Mild NPDR', 'Moderate NPDR', 'Severe NPDR', 'PDR'],
  'Skin Lesion': ['Benign Nevus', 'Melanoma', 'Basal Cell Carcinoma', 'Seborrheic Keratosis'],
  'Ultrasound Abdomen': ['Normal', 'Gallstones', 'Hepatomegaly', 'Renal Cyst', 'Ascites'],
}
const PIE_COLORS = ['#06b6d4', '#22d3ee', '#0e7490', '#164e63', '#67e8f9', '#a5f3fc', '#cffafe']
const ttStyle = { backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#e2e8f0', fontSize: '11px' }

export default function Imaging() {
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [modality, setModality] = useState('X-Ray Chest')
  const [clinicalCtx, setClinicalCtx] = useState('')
  const [analyzing, setAnalyzing] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [classifyDesc, setClassifyDesc] = useState('')
  const [classifying, setClassifying] = useState(false)
  const [classResult, setClassResult] = useState<any>(null)
  const [filterType, setFilterType] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const { data: stats } = useApi(() => getImagingStats() as any)
  const { data: studies } = useApi(() => getImaging({ imaging_type: filterType }) as any, [filterType])

  const st = stats as any

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) return
    setFile(f)
    setResult(null)
    const reader = new FileReader()
    reader.onload = () => setPreview(reader.result as string)
    reader.readAsDataURL(f)
  }

  async function handleAnalyze() {
    if (!file) return
    setAnalyzing(true)
    setResult(null)
    try {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('modality', modality)
      fd.append('clinical_context', clinicalCtx)
      const res = await analyzeImage(fd)
      setResult(res.data)
    } catch (e: any) {
      setResult({ error: e.message })
    } finally {
      setAnalyzing(false)
    }
  }

  async function handleClassify() {
    if (!classifyDesc) return
    setClassifying(true)
    setClassResult(null)
    try {
      const res = await zeroShotClassify({ description: classifyDesc, categories: CLASSIFY_CATS[modality] ?? CLASSIFY_CATS['X-Ray Chest'] })
      setClassResult(res.data)
    } catch (e: any) {
      setClassResult({ error: e.message })
    } finally {
      setClassifying(false)
    }
  }

  const byTypeData = st?.by_type ? Object.entries(st.by_type).map(([k, v]) => ({ name: k, count: v })) : []

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">Medical Imaging & CV Vision</h1>
        <p className="text-slate-500 text-sm mt-0.5">AI-powered radiology analysis — X-Ray, MRI, CT, ECG, Retinal, Skin</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Studies" value={st?.total_studies ?? '—'} icon={<Scan className="h-5 w-5" />} color="cyan" />
        <StatCard title="Abnormal Findings" value={st?.abnormal_findings ?? '—'} icon={<AlertCircle className="h-5 w-5" />} color="red" />
        <StatCard title="Urgent Cases" value={st?.urgent_cases ?? '—'} icon={<AlertCircle className="h-5 w-5" />} color="amber" />
        <StatCard title="Pending Review" value={st?.pending_review ?? '—'} icon={<Eye className="h-5 w-5" />} color="blue" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upload & Analyze */}
        <div className="lg:col-span-2 space-y-4">
          <div className="card">
            <div className="card-header flex items-center gap-2">
              <Brain className="h-4 w-4 text-cyan-400" />
              <h3 className="text-sm font-semibold text-slate-200">AI Image Analysis (CV Vision)</h3>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">Modality</label>
                  <select className="select w-full" value={modality} onChange={(e) => setModality(e.target.value)}>
                    {MODALITIES.map((m) => <option key={m}>{m}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">Clinical Context</label>
                  <input className="input" placeholder="e.g. 65yo with cough" value={clinicalCtx} onChange={(e) => setClinicalCtx(e.target.value)} />
                </div>
              </div>

              {/* Drop zone */}
              <div
                onClick={() => fileRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${preview ? 'border-cyan-500/50 bg-cyan-500/5' : 'border-slate-600 hover:border-cyan-500/50 hover:bg-slate-700/30'}`}
              >
                {preview ? (
                  <div className="space-y-2">
                    <img src={preview} alt="preview" className="mx-auto max-h-40 rounded-lg object-contain" />
                    <p className="text-xs text-slate-400">{file?.name}</p>
                    <p className="text-[10px] text-slate-500">Click to change image</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Upload className="h-8 w-8 text-slate-500 mx-auto" />
                    <p className="text-sm text-slate-400">Drop an image or click to upload</p>
                    <p className="text-xs text-slate-600">JPG, PNG, DICOM supported</p>
                  </div>
                )}
                <input ref={fileRef} type="file" accept="image/*,.dcm" className="hidden" onChange={onFileChange} />
              </div>

              <button onClick={handleAnalyze} disabled={!file || analyzing} className="btn-primary w-full py-2.5 disabled:opacity-50 flex items-center justify-center gap-2">
                {analyzing ? <><Loader className="h-4 w-4 animate-spin" /> Analyzing with Groq Vision…</> : <><Brain className="h-4 w-4" /> Analyze Image</>}
              </button>

              {/* Results */}
              {result && (
                <div className={`rounded-xl p-4 border ${result.error ? 'bg-red-500/10 border-red-500/30' : 'bg-slate-700/50 border-slate-600'}`}>
                  {result.error ? (
                    <p className="text-red-400 text-sm">{result.error}</p>
                  ) : (
                    <>
                      <div className="flex items-center gap-2 mb-3">
                        <CheckCircle className="h-4 w-4 text-emerald-400" />
                        <p className="text-sm font-semibold text-slate-200">Analysis Complete — {result.modality}</p>
                        <span className="badge-slate text-[10px]">{result.model_used}</span>
                      </div>
                      <div className="text-sm text-slate-300 whitespace-pre-wrap leading-relaxed">{result.analysis}</div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Zero-Shot Classify */}
          <div className="card">
            <div className="card-header flex items-center gap-2">
              <Brain className="h-4 w-4 text-purple-400" />
              <h3 className="text-sm font-semibold text-slate-200">Zero-Shot Classification</h3>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-xs text-slate-500">Describe imaging findings in text — AI classifies into diagnostic categories</p>
              <textarea
                className="input resize-none"
                rows={3}
                placeholder="e.g. Patchy consolidation in right lower lobe with air bronchograms…"
                value={classifyDesc}
                onChange={(e) => setClassifyDesc(e.target.value)}
              />
              <p className="text-xs text-slate-500">
                Categories for <span className="text-cyan-400">{modality}</span>: {(CLASSIFY_CATS[modality] ?? []).join(', ')}
              </p>
              <button onClick={handleClassify} disabled={!classifyDesc || classifying} className="btn-primary disabled:opacity-50 flex items-center gap-2">
                {classifying ? <><Loader className="h-4 w-4 animate-spin" /> Classifying…</> : 'Run Zero-Shot Classification'}
              </button>
              {classResult && !classResult.error && (
                <div className="bg-slate-700/50 border border-slate-600 rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-slate-200">{(classResult.result as string).match(/"prediction":\s*"([^"]+)"/)?.[1] ?? 'See result'}</p>
                    <span className="badge-cyan">{((Number((classResult.result as string).match(/"confidence":\s*([\d.]+)/)?.[1] ?? 0)) * 100).toFixed(0)}% confidence</span>
                  </div>
                  <p className="text-xs text-slate-400">{(classResult.result as string).match(/"reasoning":\s*"([^"]+)"/)?.[1] ?? classResult.result}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right panel */}
        <div className="space-y-4">
          <div className="card p-4">
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Studies by Type</h4>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={byTypeData} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={70} label={({ name, percent }) => `${name.split(' ')[0]} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                  {byTypeData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={ttStyle} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="card p-4">
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">AI Model Usage</h4>
            {st?.by_ai_model && (
              <div className="space-y-2">
                {Object.entries(st.by_ai_model).map(([model, cnt]) => (
                  <div key={model}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-400 truncate">{model}</span>
                      <span className="text-slate-300">{cnt as number}</span>
                    </div>
                    <div className="bg-slate-700 rounded-full h-1.5">
                      <div className="bg-cyan-500 h-1.5 rounded-full" style={{ width: `${((cnt as number) / (st.total_studies || 1) * 100).toFixed(0)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-4 p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
              <p className="text-xs text-emerald-400 font-medium">Avg AI Confidence</p>
              <p className="text-lg font-bold text-emerald-400">{((st?.avg_ai_confidence ?? 0) * 100).toFixed(1)}%</p>
            </div>
          </div>
        </div>
      </div>

      {/* Study Browser */}
      <div className="card">
        <div className="card-header flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-200">Study Browser</h3>
          <select className="select text-xs" value={filterType} onChange={(e) => setFilterType(e.target.value)}>
            <option value="">All Types</option>
            {MODALITIES.map((m) => <option key={m}>{m}</option>)}
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="table-head">
                {['Patient', 'Type', 'Date', 'Findings', 'AI Prediction', 'Confidence', 'Impression', 'Status'].map((h) => (
                  <th key={h} className="px-4 py-3 text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {((studies as any)?.data ?? []).slice(0, 30).map((s: any) => (
                <tr key={s.id} className="table-row">
                  <td className="px-4 py-3 text-cyan-400 font-mono text-xs">{s.patient_id}</td>
                  <td className="px-4 py-3 text-slate-300">{s.imaging_type}</td>
                  <td className="px-4 py-3 text-slate-500 text-xs">{s.study_date}</td>
                  <td className="px-4 py-3 text-slate-400 text-xs max-w-48 truncate">{s.findings}</td>
                  <td className="px-4 py-3 text-slate-300 text-xs">{s.ai_prediction}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-medium ${s.ai_confidence > 0.85 ? 'text-emerald-400' : s.ai_confidence > 0.7 ? 'text-amber-400' : 'text-red-400'}`}>
                      {(s.ai_confidence * 100).toFixed(0)}%
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs ${s.impression === 'Normal' ? 'text-emerald-400' : 'text-amber-400'}`}>{s.impression}</span>
                  </td>
                  <td className="px-4 py-3">{statusBadge(s.status)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
