import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Filter, ChevronLeft, ChevronRight, AlertCircle } from 'lucide-react'
import { useApi } from '../../hooks/useApi'
import { getPatients, getPatientStats, getDepartments } from '../../utils/api'
import StatCard from '../../components/StatCard'
import LoadingSpinner from '../../components/LoadingSpinner'
import { statusBadge } from '../../components/Badge'
import { Users, UserCheck, AlertTriangle, Activity } from 'lucide-react'

const STATUSES = ['', 'Admitted', 'Discharged', 'ICU', 'ER']

export default function PatientList() {
  const [search, setSearch] = useState('')
  const [dept, setDept] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const navigate = useNavigate()

  const { data: patients, loading } = useApi(
    () => getPatients({ search, department: dept, status, page, limit: 20 }) as any,
    [search, dept, status, page]
  )
  const { data: stats } = useApi(() => getPatientStats() as any)
  const { data: depts } = useApi(() => getDepartments() as any)

  const p = patients as any
  const s = stats as any

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">Patient Management</h1>
        <p className="text-slate-500 text-sm mt-0.5">Search, filter, and manage patient records</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Patients" value={s?.total ?? '—'} icon={<Users className="h-5 w-5" />} color="cyan" />
        <StatCard title="Admitted" value={s?.by_status?.Admitted ?? 0} icon={<UserCheck className="h-5 w-5" />} color="blue" />
        <StatCard title="ICU" value={s?.by_status?.ICU ?? 0} icon={<AlertTriangle className="h-5 w-5" />} color="red" />
        <StatCard title="High Risk" value={s?.high_risk ?? 0} subtitle="Risk score > 0.7" icon={<Activity className="h-5 w-5" />} color="amber" />
      </div>

      {/* Filters */}
      <div className="card p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            className="input pl-9"
            placeholder="Search name, ID, diagnosis…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
          />
        </div>
        <select className="select" value={dept} onChange={(e) => { setDept(e.target.value); setPage(1) }}>
          <option value="">All Departments</option>
          {(depts as string[] ?? []).map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        <select className="select" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }}>
          {STATUSES.map((s) => <option key={s} value={s}>{s || 'All Statuses'}</option>)}
        </select>
        {(search || dept || status) && (
          <button onClick={() => { setSearch(''); setDept(''); setStatus(''); setPage(1) }} className="btn-secondary flex items-center gap-1.5">
            <Filter className="h-3.5 w-3.5" /> Clear
          </button>
        )}
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? <LoadingSpinner /> : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="table-head">
                    {['ID', 'Name', 'Age/Gender', 'Department', 'Diagnosis', 'Status', 'Risk Score', 'Admit Date'].map((h) => (
                      <th key={h} className="px-4 py-3 text-left">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(p?.data ?? []).map((pt: any) => (
                    <tr
                      key={pt.id}
                      className="table-row cursor-pointer"
                      onClick={() => navigate(`/patients/${pt.id}`)}
                    >
                      <td className="px-4 py-3 text-cyan-400 font-mono text-xs">{pt.id}</td>
                      <td className="px-4 py-3 font-medium text-slate-200">{pt.name}</td>
                      <td className="px-4 py-3 text-slate-400">{pt.age}y / {pt.gender}</td>
                      <td className="px-4 py-3 text-slate-400">{pt.department}</td>
                      <td className="px-4 py-3 text-slate-300">{pt.diagnosis}</td>
                      <td className="px-4 py-3">{statusBadge(pt.status)}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-slate-700 rounded-full h-1.5 w-16">
                            <div
                              className={`h-1.5 rounded-full ${pt.risk_score > 0.7 ? 'bg-red-400' : pt.risk_score > 0.4 ? 'bg-amber-400' : 'bg-emerald-400'}`}
                              style={{ width: `${(pt.risk_score * 100).toFixed(0)}%` }}
                            />
                          </div>
                          <span className="text-xs text-slate-400">{(pt.risk_score * 100).toFixed(0)}%</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-500 text-xs">{pt.admit_date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between px-4 py-3 border-t border-slate-700">
              <p className="text-xs text-slate-500">
                Showing {((page - 1) * 20) + 1}–{Math.min(page * 20, p?.total ?? 0)} of {p?.total ?? 0} patients
              </p>
              <div className="flex gap-2">
                <button disabled={page === 1} onClick={() => setPage(page - 1)} className="btn-secondary px-2 py-1 disabled:opacity-40">
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="text-xs text-slate-400 self-center px-2">Page {page}</span>
                <button disabled={page * 20 >= (p?.total ?? 0)} onClick={() => setPage(page + 1)} className="btn-secondary px-2 py-1 disabled:opacity-40">
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
