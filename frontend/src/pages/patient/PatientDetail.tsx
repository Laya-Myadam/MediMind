import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Phone, Mail, AlertCircle, Heart, Thermometer, Droplets } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { useApi } from '../../hooks/useApi'
import { getPatient } from '../../utils/api'
import LoadingSpinner from '../../components/LoadingSpinner'
import { statusBadge } from '../../components/Badge'

const ttStyle = { backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#e2e8f0', fontSize: '11px' }

export default function PatientDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { data, loading } = useApi(() => getPatient(id!) as any)
  const p = data as any

  if (loading) return <LoadingSpinner />
  if (!p) return <div className="p-6 text-slate-400">Patient not found</div>

  return (
    <div className="p-6 space-y-6">
      <button onClick={() => navigate('/patients')} className="flex items-center gap-2 text-sm text-slate-400 hover:text-slate-100 transition-colors">
        <ArrowLeft className="h-4 w-4" /> Back to Patients
      </button>

      {/* Header */}
      <div className="card p-6">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-full bg-cyan-500/20 flex items-center justify-center text-xl font-bold text-cyan-400">
              {p.name.charAt(0)}
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-100">{p.name}</h2>
              <p className="text-slate-400 text-sm">{p.id} · {p.age}y · {p.gender} · {p.blood_group}</p>
              <p className="text-slate-500 text-xs mt-0.5">{p.address}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {statusBadge(p.status)}
            <span className="badge-blue">{p.department}</span>
            <span className="badge-slate">{p.icd_code}</span>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            ['Diagnosis', p.diagnosis],
            ['Doctor', p.doctor],
            ['Insurance', p.insurance],
            ['Admit Date', p.admit_date],
          ].map(([label, val]) => (
            <div key={label}>
              <p className="text-xs text-slate-500">{label}</p>
              <p className="text-sm text-slate-200 font-medium mt-0.5">{val}</p>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap gap-4 text-sm text-slate-400">
          <span className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" />{p.phone}</span>
          <span className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5" />{p.email}</span>
        </div>

        {p.allergies?.filter((a: string) => a !== 'None').length > 0 && (
          <div className="mt-4 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-red-400" />
            <span className="text-xs text-red-400 font-medium">Allergies: {p.allergies.join(', ')}</span>
          </div>
        )}
      </div>

      {/* Risk Scores */}
      <div className="grid grid-cols-2 gap-4">
        <div className="card p-5">
          <p className="text-xs text-slate-500 mb-2">Clinical Risk Score</p>
          <div className="flex items-end gap-2">
            <p className={`text-3xl font-bold ${p.risk_score > 0.7 ? 'text-red-400' : p.risk_score > 0.4 ? 'text-amber-400' : 'text-emerald-400'}`}>
              {(p.risk_score * 100).toFixed(0)}%
            </p>
            <p className="text-slate-500 text-sm mb-1">{p.risk_score > 0.7 ? 'High Risk' : p.risk_score > 0.4 ? 'Moderate' : 'Low Risk'}</p>
          </div>
          <div className="bg-slate-700 rounded-full h-2 mt-2">
            <div className={`h-2 rounded-full ${p.risk_score > 0.7 ? 'bg-red-400' : p.risk_score > 0.4 ? 'bg-amber-400' : 'bg-emerald-400'}`}
              style={{ width: `${(p.risk_score * 100).toFixed(0)}%` }} />
          </div>
        </div>
        <div className="card p-5">
          <p className="text-xs text-slate-500 mb-2">Readmission Risk</p>
          <div className="flex items-end gap-2">
            <p className={`text-3xl font-bold ${p.readmission_risk > 0.6 ? 'text-red-400' : p.readmission_risk > 0.35 ? 'text-amber-400' : 'text-emerald-400'}`}>
              {(p.readmission_risk * 100).toFixed(0)}%
            </p>
            <p className="text-slate-500 text-sm mb-1">30-day risk</p>
          </div>
          <div className="bg-slate-700 rounded-full h-2 mt-2">
            <div className={`h-2 rounded-full ${p.readmission_risk > 0.6 ? 'bg-red-400' : p.readmission_risk > 0.35 ? 'bg-amber-400' : 'bg-emerald-400'}`}
              style={{ width: `${(p.readmission_risk * 100).toFixed(0)}%` }} />
          </div>
        </div>
      </div>

      {/* Vitals Chart */}
      {p.vitals?.length > 0 && (
        <div className="card">
          <div className="card-header"><h3 className="text-sm font-semibold text-slate-200">Recent Vitals</h3></div>
          <div className="p-4">
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={p.vitals}>
                <XAxis dataKey="timestamp" tickFormatter={(v) => v.slice(11, 16)} tick={{ fill: '#64748b', fontSize: 10 }} />
                <YAxis tick={{ fill: '#64748b', fontSize: 10 }} />
                <Tooltip contentStyle={ttStyle} labelFormatter={(v) => v.slice(0, 16)} />
                <Line type="monotone" dataKey="heart_rate" stroke="#f87171" strokeWidth={1.5} dot={false} name="HR" />
                <Line type="monotone" dataKey="systolic_bp" stroke="#06b6d4" strokeWidth={1.5} dot={false} name="SBP" />
                <Line type="monotone" dataKey="spo2" stroke="#22d3ee" strokeWidth={1.5} dot={false} name="SpO2" />
              </LineChart>
            </ResponsiveContainer>
            <div className="flex gap-4 mt-2 text-xs text-slate-500">
              <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-red-400 inline-block" /> Heart Rate</span>
              <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-cyan-400 inline-block" /> Systolic BP</span>
              <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-cyan-300 inline-block" /> SpO2</span>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Labs */}
        <div className="card">
          <div className="card-header"><h3 className="text-sm font-semibold text-slate-200">Recent Labs</h3></div>
          <div className="divide-y divide-slate-700">
            {(p.labs ?? []).map((l: any) => (
              <div key={l.id} className="px-4 py-3 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-200">{l.test_name}</p>
                  <p className="text-[10px] text-slate-500">{l.result_date}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-300">{l.result_value} {l.unit}</p>
                  {l.is_critical && <span className="badge-red">Critical</span>}
                </div>
              </div>
            ))}
            {!p.labs?.length && <p className="p-4 text-xs text-slate-500">No lab results</p>}
          </div>
        </div>

        {/* Medications */}
        <div className="card">
          <div className="card-header"><h3 className="text-sm font-semibold text-slate-200">Medications</h3></div>
          <div className="divide-y divide-slate-700">
            {(p.medications ?? []).map((m: any) => (
              <div key={m.id} className="px-4 py-3">
                <p className="text-xs font-medium text-slate-200">{m.medication}</p>
                <p className="text-[10px] text-slate-500">{m.dosage} · {m.route}</p>
                {m.interactions?.length > 0 && (
                  <span className="badge-amber mt-1 inline-block">⚠ Interaction</span>
                )}
              </div>
            ))}
            {!p.medications?.length && <p className="p-4 text-xs text-slate-500">No medications</p>}
          </div>
        </div>

        {/* Imaging */}
        <div className="card">
          <div className="card-header"><h3 className="text-sm font-semibold text-slate-200">Imaging</h3></div>
          <div className="divide-y divide-slate-700">
            {(p.imaging ?? []).map((img: any) => (
              <div key={img.id} className="px-4 py-3">
                <p className="text-xs font-medium text-slate-200">{img.imaging_type}</p>
                <p className="text-[10px] text-slate-500">{img.study_date} · {img.ai_model}</p>
                <p className={`text-[10px] mt-0.5 ${img.impression === 'Normal' ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {img.impression}
                </p>
              </div>
            ))}
            {!p.imaging?.length && <p className="p-4 text-xs text-slate-500">No imaging</p>}
          </div>
        </div>
      </div>
    </div>
  )
}
