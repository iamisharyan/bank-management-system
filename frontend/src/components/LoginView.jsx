import React, { useState, useEffect } from 'react'
import { Landmark, Lock, BadgeCheck, Eye, EyeOff, ArrowRight, ShieldCheck, KeyRound } from 'lucide-react'
import { apiUrl } from '../api'

export default function LoginView({ authStatus, onAuthenticated }) {
  const [mode, setMode] = useState(authStatus?.needs_setup ? 'setup' : 'login')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    setError('')
    if (authStatus?.needs_setup) {
      setMode('setup')
    } else {
      setMode('login')
    }
  }, [authStatus?.needs_setup])

  const [loginForm, setLoginForm] = useState({
    employee_id: '',
    password: '',
  })

  const [initForm, setInitForm] = useState({
    employee_id: '',
    password: '',
    confirm_password: '',
  })

  const [setupForm, setSetupForm] = useState({
    branch_code: 'BR001',
    branch_name: 'Main HQ Branch',
    city: 'New York',
    address: '100 Financial Plaza',
    phone: '555-0100',
    employee_code: 'EMP001',
    first_name: '',
    last_name: '',
    email: '',
    password: '',
    salary: '95000',
  })

  const activeMode = !authStatus?.needs_setup && mode === 'setup' ? 'login' : mode

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await fetch(apiUrl('/api/auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginForm),
      })
      const data = await res.json()
      if (!res.ok) {
        if (data.code === 'PASSWORD_NOT_SET') {
          setInitForm({ employee_id: loginForm.employee_id, password: '', confirm_password: '' })
          setMode('init_password')
          setError('No password configured for this Employee ID. Set your initial password below.')
          return
        }
        throw new Error(data.error || 'Authentication failed')
      }
      onAuthenticated(data.token, data.employee)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleSetup = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await fetch(apiUrl('/api/auth/setup'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...setupForm,
          salary: parseFloat(setupForm.salary) || 95000,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Setup failed')
      onAuthenticated(data.token, data.employee)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleInitPassword = async (e) => {
    e.preventDefault()
    setError('')
    if (initForm.password !== initForm.confirm_password) {
      setError('Passwords do not match')
      return
    }
    setLoading(true)
    try {
      const res = await fetch(apiUrl('/api/auth/init-password'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employee_id: initForm.employee_id,
          password: initForm.password,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to set password')
      onAuthenticated(data.token, data.employee)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen pt-24 pb-16 px-4 flex items-center justify-center bg-[#09090b]">
      <div className="w-full max-w-md space-y-6">
        {/* Clean Institutional Card */}
        <div className="bg-zinc-900/70 border border-zinc-800 rounded-3xl p-7 shadow-2xl space-y-6">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 border-b border-zinc-800 pb-5">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-950 border border-zinc-800 text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                <ShieldCheck className="w-3 h-3 text-white" />
                <span>Employee Access Portal</span>
              </div>
              <h1 className="text-lg font-bold text-white tracking-tight">
                {activeMode === 'setup'
                  ? 'Initialize Admin Account'
                  : activeMode === 'init_password'
                  ? 'Set Employee Password'
                  : 'Staff Sign In'}
              </h1>
              <p className="text-xs text-zinc-500">
                {activeMode === 'setup'
                  ? 'No staff records found. Create the first manager credentials to unlock the terminal.'
                  : activeMode === 'init_password'
                  ? 'Assign an access password to your existing employee record.'
                  : 'Authenticate with your assigned Employee ID and password.'}
              </p>
            </div>
            <div className="w-10 h-10 rounded-2xl bg-zinc-950 border border-zinc-800 flex items-center justify-center shrink-0">
              <Landmark className="w-4 h-4 text-white" />
            </div>
          </div>

          {/* Mode Switcher when initial setup is available */}
          {authStatus?.needs_setup && (
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-zinc-950 border border-zinc-800 rounded-xl">
              <button
                type="button"
                onClick={() => { setError(''); setMode('login') }}
                className={`py-2 rounded-lg text-xs font-semibold transition-all ${
                  activeMode === 'login' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
                }`}
              >
                Staff Sign In
              </button>
              <button
                type="button"
                onClick={() => { setError(''); setMode('setup') }}
                className={`py-2 rounded-lg text-xs font-semibold transition-all ${
                  activeMode === 'setup' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
                }`}
              >
                Initial Setup
              </button>
            </div>
          )}

          {/* Error Banner */}
          {error && (
            <div className="px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-700 text-xs text-zinc-200 font-mono">
              {error}
            </div>
          )}

          {/* LOGIN FORM */}
          {activeMode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-[11px] font-semibold text-zinc-400 mb-1.5 font-mono uppercase">
                  Employee ID
                </label>
                <div className="relative">
                  <BadgeCheck className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="EMP001 or 1"
                    value={loginForm.employee_id}
                    onChange={(e) => setLoginForm({ ...loginForm, employee_id: e.target.value })}
                    required
                    autoFocus
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-white font-mono placeholder-zinc-600 focus:outline-none focus:border-zinc-500 min-h-[44px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-zinc-400 mb-1.5 font-mono uppercase">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    value={loginForm.password}
                    onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                    required
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-10 pr-10 py-2.5 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-500 min-h-[44px]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white p-1"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-3 bg-white text-black font-bold text-xs rounded-xl hover:bg-zinc-200 disabled:opacity-50 transition-all flex items-center justify-center gap-2 min-h-[44px]"
              >
                <span>{loading ? 'Verifying Credentials...' : 'Sign In to Terminal'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              {authStatus?.needs_password_init && (
                <button
                  type="button"
                  onClick={() => { setError(''); setMode('init_password') }}
                  className="w-full py-2 text-[11px] font-mono text-zinc-400 hover:text-white transition-colors"
                >
                  Existing employee without password? Initialize password &rarr;
                </button>
              )}
            </form>
          )}

          {/* INITIAL SETUP FORM (When DB has 0 employees) */}
          {activeMode === 'setup' && (
            <form onSubmit={handleSetup} className="space-y-3.5">
              {authStatus?.branch_count === 0 && (
                <div className="p-3 bg-zinc-950 border border-zinc-800 rounded-2xl space-y-2.5">
                  <div className="text-[10px] font-mono uppercase text-zinc-500">Primary Branch</div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Code (BR001)"
                      value={setupForm.branch_code}
                      onChange={(e) => setSetupForm({ ...setupForm, branch_code: e.target.value })}
                      required
                      className="bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white font-mono min-h-[38px]"
                    />
                    <input
                      type="text"
                      placeholder="Branch Name"
                      value={setupForm.branch_name}
                      onChange={(e) => setSetupForm({ ...setupForm, branch_name: e.target.value })}
                      required
                      className="bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white min-h-[38px]"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-zinc-400 mb-1">Employee ID</label>
                  <input
                    type="text"
                    placeholder="EMP001"
                    value={setupForm.employee_code}
                    onChange={(e) => setSetupForm({ ...setupForm, employee_code: e.target.value.toUpperCase() })}
                    required
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white font-mono min-h-[40px]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-zinc-400 mb-1">Role</label>
                  <input
                    type="text"
                    value="MANAGER"
                    disabled
                    className="w-full bg-zinc-950/60 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-400 font-mono min-h-[40px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-zinc-400 mb-1">First Name</label>
                  <input
                    type="text"
                    placeholder="Alex"
                    value={setupForm.first_name}
                    onChange={(e) => setSetupForm({ ...setupForm, first_name: e.target.value })}
                    required
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white min-h-[40px]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-zinc-400 mb-1">Last Name</label>
                  <input
                    type="text"
                    placeholder="Morgan"
                    value={setupForm.last_name}
                    onChange={(e) => setSetupForm({ ...setupForm, last_name: e.target.value })}
                    required
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white min-h-[40px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-zinc-400 mb-1">Staff Email</label>
                <input
                  type="email"
                  placeholder="alex.morgan@demobank.internal"
                  value={setupForm.email}
                  onChange={(e) => setSetupForm({ ...setupForm, email: e.target.value })}
                  required
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white min-h-[40px]"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-zinc-400 mb-1">Create Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Minimum 4 characters"
                    minLength={4}
                    value={setupForm.password}
                    onChange={(e) => setSetupForm({ ...setupForm, password: e.target.value })}
                    required
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 pr-10 py-2 text-xs text-white min-h-[40px]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white p-1"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-3 bg-white text-black font-bold text-xs rounded-xl hover:bg-zinc-200 disabled:opacity-50 transition-all min-h-[44px]"
              >
                {loading ? 'Creating Credentials...' : 'Initialize & Enter Dashboard'}
              </button>

              <button
                type="button"
                onClick={() => { setError(''); setMode('login') }}
                className="w-full py-2 text-[11px] font-mono text-zinc-400 hover:text-white transition-colors"
              >
                Already have an Employee ID? Sign In &rarr;
              </button>
            </form>
          )}

          {/* LEGACY PASSWORD INIT FORM */}
          {activeMode === 'init_password' && (
            <form onSubmit={handleInitPassword} className="space-y-3.5">
              <div>
                <label className="block text-[10px] font-mono uppercase text-zinc-400 mb-1">Employee ID</label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="EMP001 or 1"
                    value={initForm.employee_id}
                    onChange={(e) => setInitForm({ ...initForm, employee_id: e.target.value })}
                    required
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-10 pr-3 py-2 text-xs text-white font-mono min-h-[42px]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-mono uppercase text-zinc-400 mb-1">New Password</label>
                <input
                  type="password"
                  placeholder="Minimum 4 characters"
                  minLength={4}
                  value={initForm.password}
                  onChange={(e) => setInitForm({ ...initForm, password: e.target.value })}
                  required
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white min-h-[42px]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono uppercase text-zinc-400 mb-1">Confirm Password</label>
                <input
                  type="password"
                  placeholder="Re-enter password"
                  minLength={4}
                  value={initForm.confirm_password}
                  onChange={(e) => setInitForm({ ...initForm, confirm_password: e.target.value })}
                  required
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white min-h-[42px]"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-white text-black font-bold text-xs rounded-xl hover:bg-zinc-200 disabled:opacity-50 min-h-[44px]"
              >
                {loading ? 'Saving Password...' : 'Save Password & Sign In'}
              </button>
              <button
                type="button"
                onClick={() => { setError(''); setMode('login') }}
                className="w-full py-2 text-[11px] font-mono text-zinc-400 hover:text-white"
              >
                &larr; Back to Sign In
              </button>
            </form>
          )}
        </div>

        {/* Footer note */}
        <div className="text-center text-[11px] font-mono text-zinc-600">
          Demo Bank &bull; Encrypted Employee Session Control
        </div>
      </div>
    </div>
  )
}
