import { useState } from 'react'
import { Database, Search, Copy, Check, ChevronDown, ChevronRight, Loader } from 'lucide-react'
import { useApi } from '../../hooks/useApi'
import api from '../../utils/api'

function JsonTree({ data, depth = 0 }: { data: any; depth?: number }) {
  const [collapsed, setCollapsed] = useState(depth > 2)
  if (data === null || data === undefined) return <span className="text-slate-500">null</span>
  if (typeof data === 'boolean') return <span className="text-amber-400">{String(data)}</span>
  if (typeof data === 'number') return <span className="text-cyan-400">{data}</span>
  if (typeof data === 'string') return <span className="text-emerald-300">"{data}"</span>
  if (Array.isArray(data)) {
    if (data.length === 0) return <span className="text-slate-500">[]</span>
    return (
      <span>
        <button onClick={() => setCollapsed(!collapsed)} className="text-slate-500 hover:text-slate-300 inline-flex items-center gap-0.5">
          {collapsed ? <ChevronRight className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          Array({data.length})
        </button>
        {!collapsed && (
          <span className="block ml-4">
            {data.map((item, i) => (
              <span key={i} className="block">
                <span className="text-slate-600">{i}: </span>
                <JsonTree data={item} depth={depth + 1} />
              </span>
            ))}
          </span>
        )}
      </span>
    )
  }
  const keys = Object.keys(data)
  return (
    <span>
      <button onClick={() => setCollapsed(!collapsed)} className="text-slate-500 hover:text-slate-300 inline-flex items-center gap-0.5">
        {collapsed ? <ChevronRight className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
        {data.resourceType ? <span className="text-purple-400 font-semibold">{data.resourceType}</span> : `{${keys.length}}`}
      </button>
      {!collapsed && (
        <span className="block ml-4">
          {keys.map((k) => (
            <span key={k} className="block">
              <span className="text-blue-300">"{k}"</span>
              <span className="text-slate-500">: </span>
              <JsonTree data={data[k]} depth={depth + 1} />
            </span>
          ))}
        </span>
      )}
    </span>
  )
}

export default function FHIRViewer() {
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [bundle, setBundle] = useState<any>(null)
  const [bundleLoading, setBundleLoading] = useState(false)
  const [copied, setCopied] = useState(false)
  const [viewMode, setViewMode] = useState<'tree' | 'raw'>('tree')
  const [searchResults, setSearchResults] = useState<any[]>([])
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)

  async function doSearch() {
    if (!search.trim()) return
    setSearching(true)
    setSearchError(null)
    setSearchResults([])
    try {
      const res = await api.get(`/api/fhir/search`, { params: { name: search, limit: 10 } })
      const entries = res.data?.entry ?? []
      setSearchResults(entries.map((e: any) => e.resource))
    } catch (e: any) {
      setSearchError(e.response?.data?.detail ?? e.message ?? 'Search failed')
    } finally {
      setSearching(false)
    }
  }

  async function loadBundle(id: string) {
    setSelectedId(id); setBundleLoading(true); setBundle(null)
    try {
      const res = await api.get(`/api/fhir/patient/${id}`)
      setBundle(res.data)
    } catch (e: any) { setBundle({ error: e.response?.data?.detail ?? e.message }) }
    setBundleLoading(false)
  }

  function copyBundle() {
    navigator.clipboard.writeText(JSON.stringify(bundle, null, 2))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const resourceTypes = bundle?.entry?.reduce((acc: Record<string, number>, e: any) => {
    const t = e.resource?.resourceType ?? 'Unknown'
    acc[t] = (acc[t] ?? 0) + 1
    return acc
  }, {}) ?? {}

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
          <Database className="h-6 w-6 text-blue-400" />
          FHIR R4 Resource Viewer
        </h1>
        <p className="text-slate-500 text-sm mt-0.5">HL7 FHIR R4 compliant patient data — Patient, Observation, Condition, MedicationRequest bundles</p>
      </div>

      {/* FHIR standard badges */}
      <div className="flex flex-wrap gap-2">
        {['HL7 FHIR R4', 'LOINC Observations', 'SNOMED Conditions', 'US Core Profile', 'Bundle/Collection'].map((badge) => (
          <span key={badge} className="text-xs px-2.5 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-300">{badge}</span>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Search panel */}
        <div className="space-y-3">
          <div className="card p-4 space-y-3">
            <h3 className="text-sm font-semibold text-slate-200">Search Patients</h3>
            <div className="flex gap-2">
              <input className="input flex-1 text-sm" placeholder="Patient name…" value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && doSearch()} />
              <button onClick={doSearch} disabled={searching} className="btn-primary px-3 disabled:opacity-50">
                {searching ? <Loader className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              </button>
            </div>
            <div className="divide-y divide-slate-700/50 max-h-80 overflow-y-auto">
              {searchResults.map((p: any) => (
                <button key={p.id} onClick={() => loadBundle(p.id)}
                  className={`w-full text-left px-3 py-2.5 hover:bg-slate-700/50 transition-colors ${selectedId === p.id ? 'bg-cyan-500/10 border-l-2 border-cyan-500' : ''}`}>
                  <p className="text-sm text-slate-200">{p.name?.[0]?.text}</p>
                  <p className="text-xs text-slate-500">{p.id} · {p.gender} · {p.birthDate?.slice(0, 4)}</p>
                </button>
              ))}
              {searchError && (
                <p className="text-xs text-red-400 py-3 text-center px-2">{searchError}</p>
              )}
              {searchResults.length === 0 && search && !searching && !searchError && (
                <p className="text-xs text-slate-600 py-3 text-center">No results — try a different name</p>
              )}
              {searchResults.length === 0 && !search && (
                <p className="text-xs text-slate-600 py-3 text-center">Search by patient name to view FHIR bundle</p>
              )}
            </div>
          </div>

          {bundle && !bundle.error && (
            <div className="card p-4">
              <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Bundle Contents</h4>
              <div className="space-y-2">
                {Object.entries(resourceTypes).map(([type, count]) => (
                  <div key={type} className="flex justify-between items-center">
                    <span className="text-xs text-slate-300">{type}</span>
                    <span className="text-xs font-bold text-cyan-400">{count as number}</span>
                  </div>
                ))}
                <div className="flex justify-between items-center border-t border-slate-700 pt-2 mt-2">
                  <span className="text-xs font-semibold text-slate-400">Total</span>
                  <span className="text-xs font-bold text-slate-200">{bundle.total}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bundle viewer */}
        <div className="lg:col-span-2">
          {bundleLoading && (
            <div className="card flex items-center justify-center h-64 gap-2 text-slate-400">
              <Loader className="h-5 w-5 animate-spin text-blue-400" /> Loading FHIR bundle…
            </div>
          )}
          {bundle && !bundle.error && (
            <div className="card overflow-hidden">
              <div className="card-header flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-slate-200">FHIR Bundle</h3>
                  <p className="text-xs text-slate-500 mt-0.5">ID: {bundle.id?.slice(0, 18)}… · {bundle.timestamp?.slice(0, 10)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex bg-slate-800 rounded-lg p-0.5">
                    {(['tree', 'raw'] as const).map((m) => (
                      <button key={m} onClick={() => setViewMode(m)}
                        className={`text-xs px-3 py-1 rounded-md transition-colors ${viewMode === m ? 'bg-slate-700 text-slate-100' : 'text-slate-500 hover:text-slate-300'}`}>
                        {m === 'tree' ? 'Tree' : 'Raw JSON'}
                      </button>
                    ))}
                  </div>
                  <button onClick={copyBundle} className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-cyan-400 px-2 py-1.5 rounded-lg hover:bg-slate-700 transition-colors">
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'Copied!' : 'Copy'}
                  </button>
                </div>
              </div>
              <div className="p-4 overflow-auto max-h-[600px]">
                {viewMode === 'raw' ? (
                  <pre className="text-xs text-slate-300 font-mono leading-relaxed">
                    {JSON.stringify(bundle, null, 2)}
                  </pre>
                ) : (
                  <div className="text-xs font-mono leading-relaxed text-slate-300">
                    <JsonTree data={bundle} depth={0} />
                  </div>
                )}
              </div>
            </div>
          )}
          {!bundle && !bundleLoading && (
            <div className="card flex items-center justify-center h-64">
              <div className="text-center text-slate-600">
                <Database className="h-10 w-10 mx-auto mb-3 opacity-30" />
                <p className="text-sm">Search for a patient to view their FHIR R4 bundle</p>
                <p className="text-xs mt-1 text-slate-700">Includes Patient, Observations (LOINC), Conditions (SNOMED), MedicationRequests</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
