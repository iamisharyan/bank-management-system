import React, { useState, useEffect } from 'react'
import { Landmark, Lock, BadgeCheck, Eye, EyeOff, ArrowRight, ShieldCheck, KeyRound, UserPlus } from 'lucide-react'
import { apiUrl } from '../api'

export default function LoginView({ authStatus, onAuthenticated }) {
  const branches = authStatus?.branches || []
  const [mode, setMode] = useState(authStatus?.needs_setup ? 'register' : 'login')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    setError('')
    setMode(authStatus?.needs_setup ? 'register' : 'login')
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

  const [registerForm, setRegisterForm] = useState({
    branch_id: '',
    branch_code: 'BR001',
    branch_name: 'Main HQ Branch',
    employee_code: '',
    first_name: '',
    last_name: '',
    email: '',
    role: authStatus?.needs_setup ? 'MANAGER' : 'TELLER',
    password: '',
    salary: '65000',
  })

  useEffect(() => {
    if (branches.length > 0) {
      setRegisterForm((prev) => ({
        ...prev,
        branch_id: prev.branch_id || String(branches[0].branch_id),
      }))
    }
  }, [branches.length])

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

  const handleRegister = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const payload = {
        ...registerForm,
        branch_id: registerForm.branch_id ? parseInt(registerForm.branch_id, 10) : 0,
        salary: parseFloat(registerForm.salary) || 65000,
      }
      const res = await fetch(apiUrl('/api/auth/register'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Registration failed')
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
        <div className="bg-zinc-900/70 border border-zinc-800 rounded-3xl p-7 shadow-2xl space-y-6">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 border-b border-zinc-800 pb-5">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-950 border border-zinc-800 text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                <ShieldCheck className="w-3 h-3 text-white" />
                <span>Employee Access Portal</span>
              </div>
              <h1 className="text-lg font-bold text-white tracking-tight">
                {mode === 'register'
                  ? 'Register New Employee'
                  : mode === 'init_password'
                  ? 'Set Employee Password'
                  : 'Staff Sign In'}
              </h1>
              <p className="text-xs text-zinc-500">
                {mode === 'register'
                  ? authStatus?.needs_setup
                    ? 'No staff records found. Register your first employee account to unlock the terminal.'
                    : 'Create a new employee ID and password to access the banking terminal.'
                  : mode === 'init_password'
                  ? 'Assign an access password to your existing employee record.'
                  : 'Authenticate with your assigned Employee ID and password.'}
              </p>
            </div>
            <div className="w-10 h-10 rounded-2xl bg-zinc-950 border border-zinc-800 flex items-center justify-center shrink-0">
              <Landmark className="w-4 h-4 text-white" />
            </div>
          </div>

          {/* Always-visible Sign In / Register Switcher */}
          {mode !== 'init_password' && (
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-zinc-950 border border-zinc-800 rounded-xl">
              <button
                type="button"
                onClick={() => { setError(''); setMode('login') }}
                className={`py-2 rounded-lg text-xs font-semibold transition-all ${
                  mode === 'login' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
                }`}
              >
                Staff Sign In
              </button>
              <button
                type="button"
                onClick={() => { setError(''); setMode('register') }}
                className={`py-2 rounded-lg text-xs font-semibold transition-all ${
                  mode === 'register' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
                }`}
              >
                Register Employee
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
          {mode === 'login' && (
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

          {/* REGISTER NEW EMPLOYEE FORM */}
          {mode === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3.5">
              {branches.length === 0 ? (
                <div className="p-3 bg-zinc-950 border border-zinc-800 rounded-2xl space-y-2.5">
                  <div className="text-[10px] font-mono uppercase text-zinc-500">Primary Branch</div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Code (BR001)"
                      value={registerForm.branch_code}
                      onChange={(e) => setRegisterForm({ ...registerForm, branch_code: e.target.value })}
                      required
                      className="bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white font-mono min-h-[38px]"
                    />
                    <input
                      type="text"
                      placeholder="Branch Name"
                      value={registerForm.branch_name}
                      onChange={(e) => setRegisterForm({ ...registerForm, branch_name: e.target.value })}
                      required
                      className="bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white min-h-[38px]"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-mono uppercase text-zinc-400 mb-1">Branch</label>
                    <select
                      value={registerForm.branch_id}
                      onChange={(e) => setRegisterForm({ ...registerForm, branch_id: e.target.value })}
                      required
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white min-h-[40px]"
                    >
                      {branches.map((b) => (
                        <option key={b.branch_id} value={b.branch_id}>
                          {b.branch_name} ({b.branch_code})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono uppercase text-zinc-400 mb-1">Role</label>
                    <select
                      value={registerForm.role}
                      onChange={(e) => setRegisterForm({ ...registerForm, role: e.target.value })}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white min-h-[40px]"
                    >
                      <option value="TELLER">Teller</option>
                      <option value="MANAGER">Branch Manager</option>
                      <option value="LOAN_OFFICER">Loan Officer</option>
                      <option value="AUDITOR">Auditor</option>
                    </select>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-zinc-400 mb-1">Employee ID</label>
                  <input
                    type="text"
                    placeholder="Auto (e.g. EMP001)"
                    value={registerForm.employee_code}
                    onChange={(e) => setRegisterForm({ ...registerForm, employee_code: e.target.value.toUpperCase() })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white font-mono placeholder-zinc-600 min-h-[40px]"
                  />
                </div>
                {branches.length === 0 ? (
                  <div>
                    <label className="block text-[10px] font-mono uppercase text-zinc-400 mb-1">Role</label>
                    <select
                      value={registerForm.role}
                      onChange={(e) => setRegisterForm({ ...registerForm, role: e.target.value })}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white min-h-[40px]"
                    >
                      <option value="MANAGER">Branch Manager</option>
                      <option value="TELLER">Teller</option>
                      <option value="LOAN_OFFICER">Loan Officer</option>
                      <option value="AUDITOR">Auditor</option>
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block text-[10px] font-mono uppercase text-zinc-400 mb-1">Salary ($)</label>
                    <input
                      type="number"
                      min="20000"
                      value={registerForm.salary}
                      onChange={(e) => setRegisterForm({ ...registerForm, salary: e.target.value })}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white font-mono min-h-[40px]"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-zinc-400 mb-1">First Name</label>
                  <input
                    type="text"
                    placeholder="Alex"
                    value={registerForm.first_name}
                    onChange={(e) => setRegisterForm({ ...registerForm, first_name: e.target.value })}
                    required
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white min-h-[40px]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-zinc-400 mb-1">Last Name</label>
                  <input
                    type="text"
                    placeholder="Morgan"
                    value={registerForm.last_name}
                    onChange={(e) => setRegisterForm({ ...registerForm, last_name: e.target.value })}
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
                  value={registerForm.email}
                  onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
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
                    value={registerForm.password}
                    onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })}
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
                className="w-full mt-2 py-3 bg-white text-black font-bold text-xs rounded-xl hover:bg-zinc-200 disabled:opacity-50 transition-all flex items-center justify-center gap-2 min-h-[44px]"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>{loading ? 'Registering Employee...' : 'Register Employee & Sign In'}</span>
              </button>
            </form>
          )}

          {/* LEGACY PASSWORD INIT FORM */}
          {mode === 'init_password' && (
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

        <div className="text-center text-[11px] font-mono text-zinc-600">
          Demo Bank &bull; Encrypted Employee Session Control
        </div>
      </div>
    </div>
  )
}
