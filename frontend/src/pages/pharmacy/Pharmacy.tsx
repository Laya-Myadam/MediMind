import { useState } from 'react'
import { Pill, AlertTriangle, Package, Loader, Brain } from 'lucide-react'
import { useApi } from '../../hooks/useApi'
import { getPharmacyStats, getInventory, getMedications, getDosageRecommendation } from '../../utils/api'
import StatCard from '../../components/StatCard'
import { statusBadge } from '../../components/Badge'

export default function Pharmacy() {
  const { data: stats } = useApi(() => getPharmacyStats() as any)
  const { data: inventory } = useApi(() => getInventory() as any)
  const { data: prescriptions } = useApi(() => getMedications() as any)

  // Dosage Rec
  const [drug, setDrug] = useState('')
  const [weight, setWeight] = useState('')
  const [ptAge, setPtAge] = useState('')
  const [conditions, setConditions] = useState('')
  const [allergies, setAllergies] = useState('')
  const [dosageResult, setDosageResult] = useState<string | null>(null)
  const [dosageLoading, setDosageLoading] = useState(false)

  const st = stats as any

  async function runDosage() {
    setDosageLoading(true); setDosageResult(null)
    try {
      const res = await getDosageRecommendation({
        drug, weight_kg: Number(weight), age: Number(ptAge),
        conditions: conditions.split(',').map((s) => s.trim()).filter(Boolean),
        allergies: allergies.split(',').map((s) => s.trim()).filter(Boolean),
      })
      setDosageResult((res.data as any).recommendation)
    } catch (e: any) { setDosageResult(e.message) }
    setDosageLoading(false)
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">Pharmacy & Medications</h1>
        <p className="text-slate-500 text-sm mt-0.5">Inventory management, prescriptions, and AI dosage recommendations</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Inventory Items" value={st?.total_inventory_items ?? '—'} icon={<Package className="h-5 w-5" />} color="cyan" />
        <StatCard title="Low Stock Alerts" value={st?.low_stock_alerts ?? '—'} icon={<AlertTriangle className="h-5 w-5" />} color="red" />
        <StatCard title="Total Prescriptions" value={st?.total_prescriptions ?? '—'} icon={<Pill className="h-5 w-5" />} color="blue" />
        <StatCard title="Drug Interactions" value={st?.with_interactions ?? '—'} icon={<AlertTriangle className="h-5 w-5" />} color="amber" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          {/* Inventory */}
          <div className="card overflow-hidden">
            <div className="card-header"><h3 className="text-sm font-semibold text-slate-200">Inventory Status</h3></div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="table-head">
                    {['Item', 'Category', 'Stock', 'Reorder Level', 'Expiry', 'Supplier', 'Status'].map((h) => (
                      <th key={h} className="px-4 py-3 text-left">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {((inventory as any[]) ?? []).map((item: any) => (
                    <tr key={item.id} className={`table-row ${item.low_stock ? 'bg-red-500/5' : ''}`}>
                      <td className="px-4 py-3 text-slate-200 font-medium">{item.item_name}</td>
                      <td className="px-4 py-3 text-slate-400 text-xs">{item.category}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-16 bg-slate-700 rounded-full h-1.5">
                            <div className={`h-1.5 rounded-full ${item.low_stock ? 'bg-red-400' : 'bg-emerald-400'}`}
                              style={{ width: `${(item.quantity_in_stock / item.max_capacity * 100).toFixed(0)}%` }} />
                          </div>
                          <span className={`text-sm font-mono font-bold ${item.low_stock ? 'text-red-400' : 'text-slate-200'}`}>{item.quantity_in_stock}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-500 text-xs">{item.reorder_level}</td>
                      <td className="px-4 py-3 text-slate-500 text-xs">{item.expiry_date}</td>
                      <td className="px-4 py-3 text-slate-500 text-xs">{item.supplier}</td>
                      <td className="px-4 py-3">
                        {item.low_stock ? <span className="badge-red">Low Stock</span> : <span className="badge-green">OK</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Prescriptions */}
          <div className="card overflow-hidden">
            <div className="card-header"><h3 className="text-sm font-semibold text-slate-200">Recent Prescriptions</h3></div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="table-head">
                    {['Patient', 'Medication', 'Dosage', 'Route', 'Prescribed By', 'Status', 'Interactions'].map((h) => (
                      <th key={h} className="px-4 py-3 text-left">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {((prescriptions as any)?.data ?? []).slice(0, 20).map((m: any) => (
                    <tr key={m.id} className="table-row">
                      <td className="px-4 py-3 text-cyan-400 font-mono text-xs">{m.patient_id}</td>
                      <td className="px-4 py-3 text-slate-200 font-medium">{m.medication}</td>
                      <td className="px-4 py-3 text-slate-400 text-xs">{m.dosage}</td>
                      <td className="px-4 py-3 text-slate-500 text-xs">{m.route}</td>
                      <td className="px-4 py-3 text-slate-500 text-xs">{m.prescribed_by}</td>
                      <td className="px-4 py-3">{statusBadge(m.pharmacy_status)}</td>
                      <td className="px-4 py-3">
                        {m.interactions?.length > 0 ? (
                          <span className="badge-amber flex items-center gap-1">⚠ {m.interactions.join(', ')}</span>
                        ) : <span className="text-xs text-slate-600">—</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Dosage AI */}
        <div className="card h-fit">
          <div className="card-header flex items-center gap-2">
            <Brain className="h-4 w-4 text-cyan-400" />
            <h3 className="text-sm font-semibold text-slate-200">AI Dosage Recommendation</h3>
          </div>
          <div className="p-4 space-y-3">
            <input className="input" placeholder="Drug name e.g. Metformin" value={drug} onChange={(e) => setDrug(e.target.value)} />
            <div className="grid grid-cols-2 gap-2">
              <input className="input" placeholder="Weight (kg)" value={weight} onChange={(e) => setWeight(e.target.value)} />
              <input className="input" placeholder="Age (years)" value={ptAge} onChange={(e) => setPtAge(e.target.value)} />
            </div>
            <input className="input" placeholder="Conditions (comma-separated)" value={conditions} onChange={(e) => setConditions(e.target.value)} />
            <input className="input" placeholder="Allergies (comma-separated)" value={allergies} onChange={(e) => setAllergies(e.target.value)} />
            <button onClick={runDosage} disabled={!drug || dosageLoading} className="btn-primary w-full disabled:opacity-50 flex items-center justify-center gap-2">
              {dosageLoading ? <><Loader className="h-4 w-4 animate-spin" /> Getting recommendation…</> : 'Get Dosage Recommendation'}
            </button>
            {dosageResult && (
              <div className="bg-slate-700/50 border border-slate-600 rounded-xl p-3 text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
                {dosageResult}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
