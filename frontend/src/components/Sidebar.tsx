import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Users, Scan, Stethoscope, AlertTriangle,
  Activity, Pill, FlaskConical, CreditCard, BarChart3,
  Globe, Brain, LogOut, Heart, ChevronRight, MessageSquare, FileText, HeartHandshake,
  Shield, Database, Leaf, UserCog,
} from 'lucide-react'
import clsx from 'clsx'

const nav = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard', exact: true },
  { to: '/patients', icon: Users, label: 'Patients' },
  { to: '/emergency', icon: AlertTriangle, label: 'Emergency' },
  { to: '/icu', icon: Activity, label: 'ICU Monitor' },
  { to: '/imaging', icon: Scan, label: 'Imaging & CV' },
  { to: '/diagnostics', icon: Stethoscope, label: 'Diagnostics AI' },
  { to: '/lab', icon: FlaskConical, label: 'Lab & Pathology' },
  { to: '/pharmacy', icon: Pill, label: 'Pharmacy' },
  { to: '/billing', icon: CreditCard, label: 'Billing' },
  { to: '/analytics', icon: BarChart3, label: 'Analytics' },
  { to: '/population', icon: Globe, label: 'Population Health' },
  { to: '/clinical', icon: Brain, label: 'Clinical AI' },
  { to: '/chatbot', icon: MessageSquare, label: 'AI Chatbot' },
  { to: '/documents', icon: FileText, label: 'Doc Summarizer' },
  { to: '/mental-health', icon: HeartHandshake, label: 'Mental Health' },
  { to: '/wellness', icon: Leaf, label: 'Wellness Hub' },
  { to: '/compliance', icon: Shield, label: 'HIPAA Compliance' },
  { to: '/fhir', icon: Database, label: 'FHIR Viewer' },
  { to: '/workforce', icon: UserCog, label: 'Workforce Burnout' },
]

export default function Sidebar() {
  const navigate = useNavigate()
  const user = JSON.parse(localStorage.getItem('user') ?? '{}')

  function logout() {
    localStorage.clear()
    navigate('/login')
  }

  return (
    <aside className="w-60 flex-shrink-0 bg-slate-900 border-r border-slate-800 flex flex-col h-screen sticky top-0">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="bg-cyan-500 p-1.5 rounded-lg">
            <Heart className="h-5 w-5 text-slate-900" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-100">MediMind</p>
            <p className="text-[10px] text-slate-500 uppercase tracking-widest">AI Platform</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 overflow-y-auto space-y-0.5">
        {nav.map(({ to, icon: Icon, label, exact }) => (
          <NavLink
            key={to}
            to={to}
            end={exact}
            className={({ isActive }) =>
              clsx(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all group',
                isActive
                  ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800'
              )
            }
          >
            {({ isActive }) => (
              <>
                <Icon className="h-4 w-4 flex-shrink-0" />
                <span className="flex-1">{label}</span>
                {isActive && <ChevronRight className="h-3 w-3" />}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* User */}
      <div className="px-3 py-4 border-t border-slate-800">
        <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-slate-800 mb-1">
          <div className="h-7 w-7 rounded-full bg-cyan-500/20 flex items-center justify-center flex-shrink-0">
            <span className="text-cyan-400 text-xs font-bold">
              {user.name?.charAt(0) ?? 'U'}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-slate-200 truncate">{user.name ?? 'User'}</p>
            <p className="text-[10px] text-slate-500 truncate">{user.role ?? ''}</p>
          </div>
        </div>
        <button
          onClick={logout}
          className="flex items-center gap-2 w-full px-3 py-2 text-sm text-slate-500 hover:text-red-400 hover:bg-slate-800 rounded-lg transition-colors"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </div>
    </aside>
  )
}
