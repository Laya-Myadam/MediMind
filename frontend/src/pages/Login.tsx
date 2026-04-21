import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Heart, Eye, EyeOff, Zap } from 'lucide-react'
import { login, getDemoCredentials } from '../utils/api'
import { useApi } from '../hooks/useApi'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const { data: demos } = useApi(() => getDemoCredentials() as any)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await login(email, password)
      localStorage.setItem('token', res.data.token)
      localStorage.setItem('user', JSON.stringify({ name: res.data.name, role: res.data.role, email: res.data.email }))
      navigate('/')
    } catch {
      setError('Invalid email or password')
    } finally {
      setLoading(false)
    }
  }

  function fillDemo(d: { email: string; password: string }) {
    setEmail(d.email)
    setPassword(d.password)
  }

  return (
    <div className="min-h-screen bg-slate-950 flex">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 relative overflow-hidden items-center justify-center">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-cyan-500/10 via-transparent to-transparent" />
        <div className="relative z-10 text-center px-12 max-w-md">
          <div className="inline-flex bg-cyan-500 p-4 rounded-2xl mb-8 shadow-xl shadow-cyan-500/20">
            <Heart className="h-10 w-10 text-slate-900" />
          </div>
          <h1 className="text-4xl font-bold text-white mb-4">HealthAI Dashboard</h1>
          <p className="text-slate-400 text-lg leading-relaxed mb-8">
            AI-powered clinical intelligence platform for modern healthcare professionals.
          </p>
          <div className="grid grid-cols-2 gap-4 text-left">
            {[
              ['CV Imaging Analysis', 'X-Ray, MRI, ECG with AI'],
              ['Groq-Powered AI', 'Clinical decisions & notes'],
              ['Real-time ICU', 'Live vitals & alerts'],
              ['Population Health', 'Disease trends & risk'],
            ].map(([title, sub]) => (
              <div key={title} className="bg-slate-700/50 rounded-xl p-3 border border-slate-600/50">
                <p className="text-xs font-semibold text-cyan-400">{title}</p>
                <p className="text-xs text-slate-500 mt-0.5">{sub}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="bg-cyan-500 p-2 rounded-lg">
              <Heart className="h-5 w-5 text-slate-900" />
            </div>
            <span className="text-lg font-bold">HealthAI</span>
          </div>

          <h2 className="text-2xl font-bold text-slate-100 mb-1">Welcome back</h2>
          <p className="text-slate-500 text-sm mb-8">Sign in to your clinical dashboard</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Email</label>
              <input
                className="input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="doctor@health.ai"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Password</label>
              <div className="relative">
                <input
                  className="input pr-10"
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            {error && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2 text-sm text-red-400">
                {error}
              </div>
            )}
            <button type="submit" disabled={loading} className="btn-primary w-full py-2.5 text-base disabled:opacity-50">
              {loading ? 'Signing in…' : 'Sign In'}
            </button>
          </form>

          {/* Demo credentials */}
          {demos && (
            <div className="mt-8">
              <div className="flex items-center gap-2 mb-3">
                <Zap className="h-3.5 w-3.5 text-amber-400" />
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Demo Accounts</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(demos as any[]).map((d) => (
                  <button
                    key={d.email}
                    onClick={() => fillDemo(d)}
                    className="text-left px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 hover:border-cyan-500/50 hover:bg-slate-700 transition-all"
                  >
                    <p className="text-xs font-semibold text-cyan-400">{d.role}</p>
                    <p className="text-[10px] text-slate-500 truncate">{d.email}</p>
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
