import { useState } from 'react'
import { Shield, FileSearch, Eye, Loader, CheckCircle, AlertTriangle, Clock, XCircle, Copy, Check } from 'lucide-react'
import { useApi } from '../../hooks/useApi'
import api from '../../utils/api'

type Tab = 'audit' | 'hipaa' | 'deidentify'

const STATUS_ICON: Record<string, React.ReactNode> = {
  implemented: <CheckCircle className="h-3.5 w-3.5 text-emerald-400" />,
  partial: <Clock className="h-3.5 w-3.5 text-amber-400" />,
  pending: <XCircle className="h-3.5 w-3.5 text-slate-500" />,
}
const STATUS_COLOR: Record<string, string> = {
  implemented: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  partial: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  pending: 'text-slate-500 bg-slate-700/30 border-slate-700',
}

export default function Compliance() {
  const [tab, setTab] = useState<Tab>('audit')

  // Audit
  const { data: auditData, loading: auditLoading } = useApi(() => api.get('/api/compliance/audit-logs?limit=100') as any)
  const { data: hipaaData } = useApi(() => api.get('/api/compliance/hipaa-status') as any)
  const [filterUser, setFilterUser] = useState('')

  // De-identify
  const [rawText, setRawText] = useState('')
  const [deidResult, setDeidResult] = useState<any>(null)
  const [deidLoading, setDeidLoading] = useState(false)
  const [copied, setCopied] = useState(false)

  const ad = auditData as any
  const hd = hipaaData as any

  const filteredLogs = (ad?.logs ?? []).filter((l: any) =>
    !filterUser || l.user.toLowerCase().includes(filterUser.toLowerCase())
  )

  async function runDeidentify() {
    setDeidLoading(true); setDeidResult(null)
    try {
      const res = await api.post('/api/compliance/deidentify', { text: rawText })
      setDeidResult(res.data.result)
    } catch (e: any) { setDeidResult({ error: e.message }) }
    setDeidLoading(false)
  }

  function copyText(text: string) {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const SAMPLE_PHI = `Patient: Sarah Johnson, DOB: 03/14/1978
MRN: 4521876  |  Phone: (555) 248-9012
Address: 1421 Maple Drive, Austin, TX 78701

Dr. Michael Chen reviewed Ms. Johnson on 01/15/2024.
She reports chest pain since December 25th. SSN: 423-55-9821.
Her email is sarah.johnson@gmail.com and insurance ID is BCB-4521876.`

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
            <Shield className="h-6 w-6 text-emerald-400" />
            HIPAA Compliance & Security
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">Audit logs, PHI de-identification, and HIPAA control status</p>
        </div>
        {hd && (
          <div className="text-right">
            <p className={`text-3xl font-black ${hd.score >= 80 ? 'text-emerald-400' : hd.score >= 60 ? 'text-amber-400' : 'text-red-400'}`}>{hd.score}%</p>
            <p className="text-xs text-slate-500">Compliance Score</p>
          </div>
        )}
      </div>

      {/* Summary cards */}
      {hd && (
        <div className="grid grid-cols-3 gap-4">
          <div className="card p-4 text-center">
            <p className="text-2xl font-bold text-emerald-400">{hd.implemented}</p>
            <p className="text-xs text-slate-500 mt-1">Implemented</p>
          </div>
          <div className="card p-4 text-center">
            <p className="text-2xl font-bold text-amber-400">{hd.partial}</p>
            <p className="text-xs text-slate-500 mt-1">Partial</p>
          </div>
          <div className="card p-4 text-center">
            <p className="text-2xl font-bold text-slate-500">{hd.pending}</p>
            <p className="text-xs text-slate-500 mt-1">Pending</p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-800/50 p-1 rounded-xl w-fit">
        {([
          { id: 'audit', label: 'Audit Logs', icon: <FileSearch className="h-4 w-4" /> },
          { id: 'hipaa', label: 'HIPAA Controls', icon: <Shield className="h-4 w-4" /> },
          { id: 'deidentify', label: 'PHI De-identification', icon: <Eye className="h-4 w-4" /> },
        ] as { id: Tab; label: string; icon: React.ReactNode }[]).map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === t.id ? 'bg-slate-700 text-slate-100 shadow' : 'text-slate-500 hover:text-slate-300'}`}>
            {t.icon}{t.label}
          </button>
        ))}
      </div>

      {/* ── AUDIT LOGS ── */}
      {tab === 'audit' && (
        <div className="card overflow-hidden">
          <div className="card-header flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-200">Access Audit Trail</h3>
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-500">{ad?.phi_access_count ?? 0} PHI accesses logged</span>
              <input className="input text-xs py-1.5 w-40" placeholder="Filter by user…" value={filterUser} onChange={(e) => setFilterUser(e.target.value)} />
            </div>
          </div>
          {auditLoading ? (
            <div className="p-8 flex items-center justify-center gap-2 text-slate-400 text-sm">
              <Loader className="h-4 w-4 animate-spin text-emerald-400" /> Loading audit logs…
            </div>
          ) : (
            <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
              <table className="w-full text-xs">
                <thead className="sticky top-0">
                  <tr className="table-head">
                    {['Timestamp', 'User', 'Method', 'Resource', 'Path', 'Status', 'PHI'].map(h => (
                      <th key={h} className="px-3 py-2.5 text-left">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredLogs.slice(0, 100).map((l: any) => (
                    <tr key={l.id} className="table-row">
                      <td className="px-3 py-2 text-slate-500">{l.timestamp.slice(0, 19).replace('T', ' ')}</td>
                      <td className="px-3 py-2 text-slate-300">{l.user}</td>
                      <td className="px-3 py-2">
                        <span className={`px-1.5 py-0.5 rounded font-mono font-bold ${l.method === 'GET' ? 'text-cyan-400 bg-cyan-500/10' : 'text-amber-400 bg-amber-500/10'}`}>{l.method}</span>
                      </td>
                      <td className="px-3 py-2 text-slate-400">{l.resource}</td>
                      <td className="px-3 py-2 text-slate-600 font-mono truncate max-w-48">{l.path}</td>
                      <td className="px-3 py-2">
                        <span className={`font-bold ${l.status < 300 ? 'text-emerald-400' : l.status < 500 ? 'text-amber-400' : 'text-red-400'}`}>{l.status}</span>
                      </td>
                      <td className="px-3 py-2">
                        {l.phi_accessed
                          ? <span className="text-amber-400 flex items-center gap-1"><AlertTriangle className="h-3 w-3" />PHI</span>
                          : <span className="text-slate-600">—</span>}
                      </td>
                    </tr>
                  ))}
                  {filteredLogs.length === 0 && (
                    <tr><td colSpan={7} className="px-3 py-8 text-center text-slate-600">No logs yet — interact with the dashboard to generate audit events</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── HIPAA CONTROLS ── */}
      {tab === 'hipaa' && hd && (
        <div className="space-y-4">
          {Object.entries(hd.by_category as Record<string, any[]>).map(([category, controls]) => (
            <div key={category} className="card overflow-hidden">
              <div className="card-header">
                <h3 className="text-sm font-semibold text-slate-200">{category}</h3>
              </div>
              <div className="divide-y divide-slate-700/50">
                {controls.map((c: any) => (
                  <div key={c.id} className="flex items-center justify-between px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-mono text-slate-600 w-12">{c.id}</span>
                      <p className="text-sm text-slate-300">{c.control}</p>
                    </div>
                    <span className={`flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border ${STATUS_COLOR[c.status]}`}>
                      {STATUS_ICON[c.status]}
                      {c.status.charAt(0).toUpperCase() + c.status.slice(1)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── PHI DE-IDENTIFICATION ── */}
      {tab === 'deidentify' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-200">Input Clinical Text</h3>
              <button onClick={() => setRawText(SAMPLE_PHI)} className="text-xs text-cyan-400 hover:text-cyan-300">Load sample</button>
            </div>
            <textarea className="input resize-none font-mono text-xs" rows={10}
              placeholder="Paste clinical text containing PHI (names, dates, MRNs, phone numbers, addresses)…"
              value={rawText} onChange={(e) => setRawText(e.target.value)} />
            <button onClick={runDeidentify} disabled={!rawText.trim() || deidLoading}
              className="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-50">
              {deidLoading ? <><Loader className="h-4 w-4 animate-spin" /> De-identifying…</> : <><Eye className="h-4 w-4" /> De-identify PHI</>}
            </button>
          </div>

          <div className="space-y-4">
            {deidResult && !deidResult.error && (
              <>
                <div className="card p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-200">De-identified Output</h3>
                    <button onClick={() => copyText(deidResult.deidentified_text)}
                      className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-cyan-400">
                      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {copied ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                  <div className="bg-slate-800/50 rounded-xl p-3 font-mono text-xs text-emerald-300 whitespace-pre-wrap border border-slate-700">
                    {deidResult.deidentified_text}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="card p-3 text-center">
                    <p className="text-2xl font-bold text-amber-400">{deidResult.phi_count}</p>
                    <p className="text-xs text-slate-500">PHI Items Found</p>
                  </div>
                  <div className="card p-3 text-center">
                    <p className={`text-2xl font-bold ${deidResult.risk_level === 'High' ? 'text-red-400' : deidResult.risk_level === 'Medium' ? 'text-amber-400' : 'text-emerald-400'}`}>
                      {deidResult.risk_level}
                    </p>
                    <p className="text-xs text-slate-500">Risk Level</p>
                  </div>
                  <div className="card p-3 text-center">
                    <p className="text-2xl font-bold text-emerald-400">{deidResult.phi_found?.length ?? 0}</p>
                    <p className="text-xs text-slate-500">Replacements</p>
                  </div>
                </div>

                {deidResult.phi_found?.length > 0 && (
                  <div className="card overflow-hidden">
                    <div className="card-header"><h3 className="text-sm font-semibold text-slate-200">PHI Found & Replaced</h3></div>
                    <div className="divide-y divide-slate-700/50 max-h-48 overflow-y-auto">
                      {deidResult.phi_found.map((item: any, i: number) => (
                        <div key={i} className="flex items-center justify-between px-4 py-2 text-xs">
                          <span className="text-amber-400 font-medium">{item.type}</span>
                          <span className="text-slate-500 line-through">{item.original}</span>
                          <span className="text-emerald-400 font-mono">{item.replacement}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
            {deidResult?.error && <p className="text-xs text-red-400">{deidResult.error}</p>}
            {!deidResult && (
              <div className="card flex items-center justify-center h-64">
                <div className="text-center text-slate-600">
                  <Eye className="h-8 w-8 mx-auto mb-2 opacity-40" />
                  <p className="text-sm">Paste clinical text and click De-identify</p>
                  <p className="text-xs mt-1">Removes names, dates, MRNs, phones, addresses and more</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
