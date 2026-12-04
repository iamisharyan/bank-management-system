import React, { useState, useEffect } from 'react'
import {
  Landmark,
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  ArrowLeftRight,
  Users,
  CreditCard,
  Building2,
  ReceiptText,
  RefreshCw,
  Check,
  AlertCircle,
  Search,
  Briefcase,
  ChevronUp,
  LayoutDashboard,
  LogOut,
  BadgeCheck,
} from 'lucide-react'
import LoginView from './components/LoginView'
import DashboardOverview from './components/DashboardOverview'
import { apiUrl } from './api'

const TOKEN_STORAGE_KEY = 'demobank_employee_token'

export default function App() {
  const [initialLoading, setInitialLoading] = useState(true)
  const [loadProgress, setLoadProgress] = useState(15)

  // Auth Session State
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY) || '')
  const [authStatus, setAuthStatus] = useState({ needs_setup: false, employee_count: 0, branch_count: 0, needs_password_init: false })
  const [activeOperator, setActiveOperator] = useState(null)

  // Active Desk/Tab for Employee Operations
  const [activeTab, setActiveTab] = useState('dashboard')

  // Redesigned Dynamic Island state (shows ONLY bank name by default)
  const [islandOpen, setIslandOpen] = useState(false)
  const [islandAlert, setIslandAlert] = useState(null)

  // Core Data
  const [stats, setStats] = useState({
    total_customers: 0,
    total_accounts: 0,
    total_deposits: 0,
    total_loans: 0,
    total_branches: 0,
    total_employees: 0,
  })

  const [accounts, setAccounts] = useState([])
  const [customers, setCustomers] = useState([])
  const [branches, setBranches] = useState([])
  const [transactions, setTransactions] = useState([])
  const [loans, setLoans] = useState([])
  const [cards, setCards] = useState([])
  const [employees, setEmployees] = useState([])

  const [syncing, setSyncing] = useState(false)
  const [toast, setToast] = useState(null)
  const [accountSearch, setAccountSearch] = useState('')
  const [ledgerSearch, setLedgerSearch] = useState('')

  // Teller Forms
  const [depositForm, setDepositForm] = useState({ account_number: '', amount: '', description: '' })
  const [withdrawForm, setWithdrawForm] = useState({ account_number: '', amount: '', description: '' })
  const [transferForm, setTransferForm] = useState({ from_account_number: '', to_account_number: '', amount: '', description: '' })

  // Desk Forms
  const [openAccountForm, setOpenAccountForm] = useState({ customer_id: '', branch_id: '', account_type: 'SAVINGS', initial_deposit: '500' })
  const [customerForm, setCustomerForm] = useState({ first_name: '', last_name: '', email: '', phone: '', national_id: '', address: '', date_of_birth: '1995-06-15' })
  const [branchForm, setBranchForm] = useState({ branch_code: '', branch_name: '', city: '', address: '', phone: '' })
  const [employeeForm, setEmployeeForm] = useState({ employee_code: '', branch_id: '', first_name: '', last_name: '', email: '', password: '', role: 'TELLER', salary: '65000' })
  const [loanForm, setLoanForm] = useState({ customer_id: '', branch_id: '', loan_type: 'PERSONAL', amount: '15000', interest_rate: '7.5', duration_months: '36' })
  const [cardForm, setCardForm] = useState({ account_number: '', card_type: 'DEBIT', daily_limit: '25000' })

  const operatorName = activeOperator ? `${activeOperator.first_name} ${activeOperator.last_name}` : 'Staff'

  // Trigger feedback via Dynamic Island and Toast
  const triggerNotification = (title, detail, isError = false) => {
    setToast({ message: `${title}: ${detail}`, isError })
    setIslandAlert({ title, detail, isError })
    setIslandOpen(true)
    setTimeout(() => setToast(null), 3500)
    setTimeout(() => {
      setIslandAlert(null)
      setIslandOpen(false)
    }, 4000)
  }

  const refreshAuthStatus = async () => {
    try {
      const res = await fetch(apiUrl('/api/auth/status'))
      if (res.ok) {
        const statusData = await res.json()
        setAuthStatus(statusData)
      }
    } catch {
      // Ignore network hiccup during boot
    }
  }

  const clearSession = () => {
    localStorage.removeItem(TOKEN_STORAGE_KEY)
    setToken('')
    setActiveOperator(null)
    setIslandOpen(false)
    setActiveTab('dashboard')
    setAccounts([])
    setCustomers([])
    setBranches([])
    setTransactions([])
    setLoans([])
    setCards([])
    setEmployees([])
  }

  const fetchAPI = async (url, options = {}, overrideToken = null) => {
    const activeToken = overrideToken || token
    try {
      const headers = {
        ...(options.headers || {}),
        ...(activeToken ? { Authorization: `Bearer ${activeToken}` } : {}),
      }
      const res = await fetch(apiUrl(url), { ...options, headers })
      const data = await res.json()
      if (res.status === 401) {
        clearSession()
        refreshAuthStatus()
        throw new Error(data.error || 'Session expired. Please sign in again.')
      }
      if (!res.ok) throw new Error(data.error || 'Server error occurred')
      return data
    } catch (err) {
      triggerNotification('System Alert', err.message, true)
      throw err
    }
  }

  const loadAllData = async (overrideToken = null) => {
    if (!overrideToken && !token) return
    setSyncing(true)
    try {
      const [s, b, c, a, t, l, cd, e] = await Promise.all([
        fetchAPI('/api/dashboard/stats', {}, overrideToken).catch(() => null),
        fetchAPI('/api/branches', {}, overrideToken).catch(() => []),
        fetchAPI('/api/customers', {}, overrideToken).catch(() => []),
        fetchAPI('/api/accounts', {}, overrideToken).catch(() => []),
        fetchAPI('/api/transactions', {}, overrideToken).catch(() => []),
        fetchAPI('/api/loans', {}, overrideToken).catch(() => []),
        fetchAPI('/api/cards', {}, overrideToken).catch(() => []),
        fetchAPI('/api/employees', {}, overrideToken).catch(() => []),
      ])

      if (s) setStats(s)
      setBranches(b || [])
      setCustomers(c || [])
      setAccounts(a || [])
      setTransactions(t || [])
      setLoans(l || [])
      setCards(cd || [])
      setEmployees(e || [])

      if (a && a.length > 0) {
        setDepositForm(prev => ({ ...prev, account_number: prev.account_number || a[0].account_number }))
        setWithdrawForm(prev => ({ ...prev, account_number: prev.account_number || a[0].account_number }))
        setTransferForm(prev => ({
          ...prev,
          from_account_number: prev.from_account_number || a[0].account_number,
          to_account_number: prev.to_account_number || (a.length > 1 ? a[1].account_number : a[0].account_number),
        }))
        setCardForm(prev => ({ ...prev, account_number: prev.account_number || a[0].account_number }))
      }
      if (c && c.length > 0) {
        setOpenAccountForm(prev => ({ ...prev, customer_id: prev.customer_id || c[0].customer_id }))
        setLoanForm(prev => ({ ...prev, customer_id: prev.customer_id || c[0].customer_id }))
      }
      if (b && b.length > 0) {
        setOpenAccountForm(prev => ({ ...prev, branch_id: prev.branch_id || b[0].branch_id }))
        setEmployeeForm(prev => ({ ...prev, branch_id: prev.branch_id || b[0].branch_id }))
        setLoanForm(prev => ({ ...prev, branch_id: prev.branch_id || b[0].branch_id }))
      }
    } finally {
      setSyncing(false)
    }
  }

  const handleAuthenticated = async (newToken, employee) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, newToken)
    setToken(newToken)
    setActiveOperator(employee)
    setAuthStatus(prev => ({ ...prev, needs_setup: false, employee_count: Math.max(1, prev.employee_count || 1) }))
    setActiveTab('dashboard')
    await loadAllData(newToken)
    triggerNotification('Session Verified', `${employee.employee_code} (${employee.first_name} ${employee.last_name})`)
  }

  const handleLogout = async () => {
    if (token) {
      await fetch(apiUrl('/api/auth/logout'), {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {})
    }
    await refreshAuthStatus()
    clearSession()
    triggerNotification('Signed Out', 'Employee session closed')
  }

  // Fast boot splash & session verification sequence
  useEffect(() => {
    const bootstrap = async () => {
      setLoadProgress(45)
      await refreshAuthStatus()
      setLoadProgress(80)

      const savedToken = localStorage.getItem(TOKEN_STORAGE_KEY)
      if (savedToken) {
        try {
          const res = await fetch(apiUrl('/api/auth/me'), {
            headers: { Authorization: `Bearer ${savedToken}` },
          })
          if (res.ok) {
            const emp = await res.json()
            setToken(savedToken)
            setActiveOperator(emp)
            await loadAllData(savedToken)
          } else {
            localStorage.removeItem(TOKEN_STORAGE_KEY)
            setToken('')
          }
        } catch {
          localStorage.removeItem(TOKEN_STORAGE_KEY)
          setToken('')
        }
      }
      setLoadProgress(100)
      setTimeout(() => setInitialLoading(false), 260)
    }

    bootstrap()
  }, [])

  // Action Handlers
  const handleDeposit = async (e) => {
    e.preventDefault()
    await fetchAPI('/api/accounts/deposit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        account_number: depositForm.account_number,
        amount: parseFloat(depositForm.amount),
        description: depositForm.description || `Counter Deposit [Op: ${activeOperator?.employee_code}]`,
      }),
    })
    triggerNotification('Deposit Successful', `$${Number(depositForm.amount).toFixed(2)} credited to ${depositForm.account_number}`)
    setDepositForm(prev => ({ ...prev, amount: '', description: '' }))
    loadAllData()
  }

  const handleWithdraw = async (e) => {
    e.preventDefault()
    await fetchAPI('/api/accounts/withdraw', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        account_number: withdrawForm.account_number,
        amount: parseFloat(withdrawForm.amount),
        description: withdrawForm.description || `Counter Withdrawal [Op: ${activeOperator?.employee_code}]`,
      }),
    })
    triggerNotification('Withdrawal Approved', `$${Number(withdrawForm.amount).toFixed(2)} debited from ${withdrawForm.account_number}`)
    setWithdrawForm(prev => ({ ...prev, amount: '', description: '' }))
    loadAllData()
  }

  const handleTransfer = async (e) => {
    e.preventDefault()
    await fetchAPI('/api/accounts/transfer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from_account_number: transferForm.from_account_number,
        to_account_number: transferForm.to_account_number,
        amount: parseFloat(transferForm.amount),
        description: transferForm.description || `Teller Wire Transfer [Op: ${activeOperator?.employee_code}]`,
      }),
    })
    triggerNotification('Transfer Executed', `$${Number(transferForm.amount).toFixed(2)} moved to ${transferForm.to_account_number}`)
    setTransferForm(prev => ({ ...prev, amount: '', description: '' }))
    loadAllData()
  }

  const handleOpenAccount = async (e) => {
    e.preventDefault()
    const res = await fetchAPI('/api/accounts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer_id: parseInt(openAccountForm.customer_id),
        branch_id: parseInt(openAccountForm.branch_id),
        account_type: openAccountForm.account_type,
        initial_deposit: parseFloat(openAccountForm.initial_deposit),
      }),
    })
    triggerNotification('Account Originated', `Assigned ${res.account_number}`)
    loadAllData()
  }

  const handleCreateCustomer = async (e) => {
    e.preventDefault()
    await fetchAPI('/api/customers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(customerForm),
    })
    triggerNotification('Client KYC Verified', `${customerForm.first_name} ${customerForm.last_name}`)
    setCustomerForm({ first_name: '', last_name: '', email: '', phone: '', national_id: '', address: '', date_of_birth: '1995-06-15' })
    loadAllData()
  }

  const handleCreateBranch = async (e) => {
    e.preventDefault()
    await fetchAPI('/api/branches', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(branchForm),
    })
    triggerNotification('Branch Registered', branchForm.branch_name)
    setBranchForm({ branch_code: '', branch_name: '', city: '', address: '', phone: '' })
    loadAllData()
  }

  const handleCreateEmployee = async (e) => {
    e.preventDefault()
    const res = await fetchAPI('/api/employees', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...employeeForm,
        branch_id: parseInt(employeeForm.branch_id),
        salary: parseFloat(employeeForm.salary),
      }),
    })
    triggerNotification('Staff Onboarded', `${res.employee_code} (${employeeForm.first_name} ${employeeForm.last_name})`)
    setEmployeeForm(prev => ({ ...prev, employee_code: '', first_name: '', last_name: '', email: '', password: '' }))
    loadAllData()
  }

  const handleApplyLoan = async (e) => {
    e.preventDefault()
    await fetchAPI('/api/loans/apply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer_id: parseInt(loanForm.customer_id),
        branch_id: parseInt(loanForm.branch_id),
        loan_type: loanForm.loan_type,
        amount: parseFloat(loanForm.amount),
        interest_rate: parseFloat(loanForm.interest_rate),
        duration_months: parseInt(loanForm.duration_months),
      }),
    })
    triggerNotification('Loan Filed', `Amount: $${loanForm.amount}`)
    loadAllData()
  }

  const handleApproveLoan = async (loanId) => {
    await fetchAPI(`/api/loans/${loanId}/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'APPROVED' }),
    })
    triggerNotification('Loan Approved', `Contract #${loanId} approved by ${activeOperator?.employee_code}`)
    loadAllData()
  }

  const handleIssueCard = async (e) => {
    e.preventDefault()
    const res = await fetchAPI('/api/cards/issue', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        account_number: cardForm.account_number,
        card_type: cardForm.card_type,
        daily_limit: parseFloat(cardForm.daily_limit),
      }),
    })
    triggerNotification('Card Issued', `Card #${res.card_number}`)
    loadAllData()
  }

  const handleResetDatabase = async () => {
    if (window.confirm('Reset database schema to empty tables? You will need to re-initialize the admin employee.')) {
      await fetchAPI('/api/database/reset', { method: 'POST' })
      clearSession()
      await refreshAuthStatus()
      triggerNotification('Ledger Reset', 'All 7 tables reset cleanly')
    }
  }

  // Filtered lists
  const filteredAccounts = accounts.filter(a =>
    a.account_number.toLowerCase().includes(accountSearch.toLowerCase()) ||
    (a.customer_name && a.customer_name.toLowerCase().includes(accountSearch.toLowerCase()))
  )

  const filteredTransactions = transactions.filter(t =>
    t.account_number.toLowerCase().includes(ledgerSearch.toLowerCase()) ||
    t.transaction_type.toLowerCase().includes(ledgerSearch.toLowerCase())
  )

  // 1. BOOT SPLASH SCREEN
  if (initialLoading) {
    return (
      <div className="fixed inset-0 bg-[#09090b] text-white flex flex-col items-center justify-center z-[100] px-4">
        <div className="w-14 h-14 border border-zinc-700 bg-zinc-900 rounded-2xl flex items-center justify-center mb-6 shadow-2xl">
          <Landmark className="w-6 h-6 text-white" />
        </div>
        
        <div className="text-center space-y-1 mb-8">
          <h1 className="text-sm font-bold tracking-widest uppercase text-white font-mono">Demo Bank</h1>
          <p className="text-xs text-zinc-500 font-mono">Employee Operating Terminal &bull; Initializing</p>
        </div>

        <div className="w-48 h-1 bg-zinc-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-white transition-all duration-300 ease-out"
            style={{ width: `${loadProgress}%` }}
          />
        </div>

        <div className="mt-4 text-[11px] font-mono text-zinc-600">
          {loadProgress}% loaded
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-300 font-sans selection:bg-white selection:text-black antialiased pb-20">

      {/* 2. REDESIGNED DYNAMIC ISLAND (SHOWS ONLY "Demo Bank" BY DEFAULT) */}
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50">
        <div
          onClick={() => setIslandOpen(!islandOpen)}
          className={`bg-zinc-900/95 border border-zinc-700/80 backdrop-blur-2xl shadow-2xl transition-all duration-300 ease-out cursor-pointer select-none text-white ${
            islandOpen
              ? 'w-[360px] rounded-3xl p-5'
              : 'w-auto px-6 py-2 rounded-full flex items-center justify-center hover:border-zinc-500'
          }`}
        >
          {islandAlert ? (
            <div className="flex items-center gap-3 w-full py-0.5">
              <div className="w-5 h-5 rounded-full bg-white text-black flex items-center justify-center shrink-0">
                {islandAlert.isError ? <AlertCircle className="w-3 h-3 text-black" /> : <Check className="w-3 h-3 text-black" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-semibold text-white truncate">{islandAlert.title}</div>
                <div className="text-[11px] text-zinc-400 truncate">{islandAlert.detail}</div>
              </div>
            </div>
          ) : !islandOpen ? (
            /* ONLY SHOW BANK NAME BY DEFAULT AS REQUESTED */
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
              <span className="text-xs font-semibold tracking-wider text-white uppercase font-mono">
                Demo Bank
              </span>
            </div>
          ) : (
            /* EXPANDED TERMINAL DRAWER */
            <div className="space-y-3.5 text-xs">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-2.5">
                <div className="flex items-center gap-2 font-mono font-bold text-white uppercase tracking-wider text-[11px]">
                  <span>Demo Bank</span>
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); setIslandOpen(false); }}
                  className="p-1 hover:bg-zinc-800 rounded-full text-zinc-400 hover:text-white"
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Active Operator Desk Info */}
              {activeOperator ? (
                <>
                  <div className="p-3 bg-zinc-950 border border-zinc-800 rounded-xl space-y-1">
                    <div className="flex justify-between items-center text-[10px] text-zinc-500 font-mono uppercase">
                      <span>ID: {activeOperator.employee_code}</span>
                      <span className="text-zinc-300 font-bold">{activeOperator.role}</span>
                    </div>
                    <div className="text-xs font-semibold text-white">{operatorName}</div>
                    <div className="text-[11px] text-zinc-400 truncate">{activeOperator.branch_name || 'Main Branch'}</div>
                  </div>

                  {/* Quick Metrics */}
                  <div className="grid grid-cols-3 gap-2 text-[11px] font-mono">
                    <div className="p-2 bg-zinc-800/40 rounded-lg text-center">
                      <div className="text-zinc-500 text-[10px]">Accounts</div>
                      <div className="font-semibold text-white mt-0.5">{stats.total_accounts}</div>
                    </div>
                    <div className="p-2 bg-zinc-800/40 rounded-lg text-center">
                      <div className="text-zinc-500 text-[10px]">Clients</div>
                      <div className="font-semibold text-white mt-0.5">{stats.total_customers}</div>
                    </div>
                    <div className="p-2 bg-zinc-800/40 rounded-lg text-center">
                      <div className="text-zinc-500 text-[10px]">Loans</div>
                      <div className="font-semibold text-white mt-0.5">{stats.total_loans}</div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex justify-between items-center pt-2 border-t border-zinc-800 text-[11px] text-zinc-400">
                    <button
                      onClick={(e) => { e.stopPropagation(); loadAllData(); }}
                      className="flex items-center gap-1.5 hover:text-white"
                    >
                      <RefreshCw className={`w-3 h-3 ${syncing ? 'animate-spin' : ''}`} />
                      <span>Sync</span>
                    </button>

                    <button
                      onClick={(e) => { e.stopPropagation(); handleResetDatabase(); }}
                      className="hover:text-white"
                    >
                      Reset DB
                    </button>

                    <button
                      onClick={(e) => { e.stopPropagation(); handleLogout(); }}
                      className="flex items-center gap-1 text-white hover:text-zinc-300 font-semibold"
                    >
                      <LogOut className="w-3 h-3" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </>
              ) : (
                <div className="p-3 bg-zinc-950 border border-zinc-800 rounded-xl text-[11px] text-zinc-400 font-mono">
                  Authentication required. Sign in with your Employee ID and password below.
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 3. AUTHENTICATION GATE OR EMPLOYEE TERMINAL */}
      {!token || !activeOperator ? (
        <LoginView authStatus={authStatus} onAuthenticated={handleAuthenticated} />
      ) : (
      <div className="pt-20 max-w-6xl mx-auto px-4 sm:px-6 space-y-6">

        {/* Employee Session Bar */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 p-4 bg-zinc-900/70 border border-zinc-800 rounded-2xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-zinc-800 border border-zinc-700 rounded-xl flex items-center justify-center text-white">
              <Briefcase className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                  Employee Terminal
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-white text-black font-bold">
                  <BadgeCheck className="w-3 h-3" />
                  {activeOperator.employee_code}
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-800 border border-zinc-700 text-zinc-300">
                  {activeOperator.role}
                </span>
              </div>
              <div className="text-xs text-zinc-400 mt-0.5">
                Signed in as <strong className="text-white font-medium">{operatorName}</strong> &bull; {activeOperator.branch_name || 'Main Branch'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 self-stretch sm:self-auto">
            <button
              onClick={() => loadAllData()}
              className="flex items-center gap-1.5 px-3 py-2 bg-zinc-950 border border-zinc-800 hover:border-zinc-600 rounded-xl text-xs text-zinc-300 hover:text-white transition-colors min-h-[38px]"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
              <span>Sync</span>
            </button>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-white text-black hover:bg-zinc-200 rounded-xl text-xs font-bold transition-colors min-h-[38px]"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Live Bank Metrics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-3.5">
            <div className="text-[11px] font-medium text-zinc-500">Vault Total</div>
            <div className="mt-1 font-mono text-lg font-bold text-white tracking-tight">
              ${Number(stats.total_deposits).toLocaleString(undefined, { minimumFractionDigits: 0 })}
            </div>
          </div>
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-3.5">
            <div className="text-[11px] font-medium text-zinc-500">Accounts</div>
            <div className="mt-1 font-mono text-lg font-bold text-white">{stats.total_accounts}</div>
          </div>
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-3.5">
            <div className="text-[11px] font-medium text-zinc-500">Clients</div>
            <div className="mt-1 font-mono text-lg font-bold text-white">{stats.total_customers}</div>
          </div>
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-3.5">
            <div className="text-[11px] font-medium text-zinc-500">Active Loans</div>
            <div className="mt-1 font-mono text-lg font-bold text-white">{stats.total_loans}</div>
          </div>
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-3.5">
            <div className="text-[11px] font-medium text-zinc-500">Branches</div>
            <div className="mt-1 font-mono text-lg font-bold text-white">{stats.total_branches}</div>
          </div>
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-3.5">
            <div className="text-[11px] font-medium text-zinc-500">Personnel</div>
            <div className="mt-1 font-mono text-lg font-bold text-white">{stats.total_employees}</div>
          </div>
        </div>

        {/* Employee Operations Navigation Desks */}
        <div className="flex gap-1.5 p-1.5 bg-zinc-900/80 border border-zinc-800 rounded-xl overflow-x-auto">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
            { id: 'teller', label: 'Teller Counter', icon: ArrowLeftRight },
            { id: 'accounts', label: 'Account Desk', icon: Wallet },
            { id: 'customers', label: 'Customer KYC', icon: Users },
            { id: 'ledger', label: 'Audit Ledger', icon: ReceiptText },
            { id: 'loans', label: 'Loan Underwriting', icon: Landmark },
            { id: 'cards', label: 'Card Issuance', icon: CreditCard },
            { id: 'branches', label: 'Branch & Staff', icon: Building2 },
          ].map(desk => {
            const Icon = desk.icon
            const isActive = activeTab === desk.id
            return (
              <button
                key={desk.id}
                onClick={() => setActiveTab(desk.id)}
                className={`flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all min-h-[40px] ${
                  isActive
                    ? 'bg-white text-black font-semibold shadow-sm'
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-800/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{desk.label}</span>
              </button>
            )
          })}
        </div>

        {/* DESK 0: DASHBOARD OVERVIEW */}
        {activeTab === 'dashboard' && (
          <DashboardOverview
            activeOperator={activeOperator}
            stats={stats}
            transactions={transactions}
            loans={loans}
            accounts={accounts}
            onNavigate={setActiveTab}
            onApproveLoan={handleApproveLoan}
          />
        )}

        {/* DESK 1: TELLER COUNTER (DEPOSITS, WITHDRAWALS, TRANSFERS) */}
        {activeTab === 'teller' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Cash Deposit */}
            <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-zinc-800 border border-zinc-700 flex items-center justify-center text-white">
                    <ArrowDownLeft className="w-3.5 h-3.5" />
                  </div>
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider">Cash Deposit</h3>
                </div>
                <span className="text-[10px] font-mono text-zinc-500 uppercase">Credit Entry</span>
              </div>

              <form onSubmit={handleDeposit} className="space-y-3">
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Target Account</label>
                  <select
                    value={depositForm.account_number}
                    onChange={e => setDepositForm({ ...depositForm, account_number: e.target.value })}
                    required
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-zinc-500 min-h-[40px]"
                  >
                    {accounts.length === 0 ? (
                      <option value="">No accounts open</option>
                    ) : (
                      accounts.map(a => (
                        <option key={a.account_number} value={a.account_number}>
                          {a.account_number} &bull; {a.customer_name} (${Number(a.balance).toFixed(2)})
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Deposit Amount ($)</label>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    placeholder="1000.00"
                    value={depositForm.amount}
                    onChange={e => setDepositForm({ ...depositForm, amount: e.target.value })}
                    required
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-zinc-500 min-h-[40px]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Audit Remarks</label>
                  <input
                    type="text"
                    placeholder="Counter Cash Deposit"
                    value={depositForm.description}
                    onChange={e => setDepositForm({ ...depositForm, description: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-zinc-500 min-h-[40px]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={accounts.length === 0}
                  className="w-full mt-2 py-2.5 bg-white text-black font-bold text-xs rounded-xl hover:bg-zinc-200 disabled:opacity-40 transition-all min-h-[42px]"
                >
                  Post Cash Deposit
                </button>
              </form>
            </div>

            {/* Cash Withdrawal */}
            <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-zinc-800 border border-zinc-700 flex items-center justify-center text-white">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </div>
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider">Cash Withdrawal</h3>
                </div>
                <span className="text-[10px] font-mono text-zinc-500 uppercase">Debit Entry</span>
              </div>

              <form onSubmit={handleWithdraw} className="space-y-3">
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Source Account</label>
                  <select
                    value={withdrawForm.account_number}
                    onChange={e => setWithdrawForm({ ...withdrawForm, account_number: e.target.value })}
                    required
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-zinc-500 min-h-[40px]"
                  >
                    {accounts.length === 0 ? (
                      <option value="">No accounts open</option>
                    ) : (
                      accounts.map(a => (
                        <option key={a.account_number} value={a.account_number}>
                          {a.account_number} &bull; {a.customer_name} (${Number(a.balance).toFixed(2)})
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Withdrawal Amount ($)</label>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    placeholder="250.00"
                    value={withdrawForm.amount}
                    onChange={e => setWithdrawForm({ ...withdrawForm, amount: e.target.value })}
                    required
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-zinc-500 min-h-[40px]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Audit Remarks</label>
                  <input
                    type="text"
                    placeholder="Counter Cash Withdrawal"
                    value={withdrawForm.description}
                    onChange={e => setWithdrawForm({ ...withdrawForm, description: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-zinc-500 min-h-[40px]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={accounts.length === 0}
                  className="w-full mt-2 py-2.5 bg-zinc-800 border border-zinc-700 text-white font-bold text-xs rounded-xl hover:bg-zinc-750 disabled:opacity-40 transition-all min-h-[42px]"
                >
                  Approve Withdrawal
                </button>
              </form>
            </div>

            {/* Wire Transfer */}
            <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-zinc-800 border border-zinc-700 flex items-center justify-center text-white">
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                  </div>
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider">Wire Fund Transfer</h3>
                </div>
                <span className="text-[10px] font-mono text-zinc-500 uppercase">ACID Safe</span>
              </div>

              <form onSubmit={handleTransfer} className="space-y-3">
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Origin Account (Debit)</label>
                  <select
                    value={transferForm.from_account_number}
                    onChange={e => setTransferForm({ ...transferForm, from_account_number: e.target.value })}
                    required
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-zinc-500 min-h-[40px]"
                  >
                    {accounts.map(a => (
                      <option key={`from-${a.account_number}`} value={a.account_number}>
                        {a.account_number} &bull; ${Number(a.balance).toFixed(2)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Beneficiary Account (Credit)</label>
                  <select
                    value={transferForm.to_account_number}
                    onChange={e => setTransferForm({ ...transferForm, to_account_number: e.target.value })}
                    required
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-zinc-500 min-h-[40px]"
                  >
                    {accounts.map(a => (
                      <option key={`to-${a.account_number}`} value={a.account_number}>
                        {a.account_number} &bull; {a.customer_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Transfer Amount ($)</label>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    placeholder="500.00"
                    value={transferForm.amount}
                    onChange={e => setTransferForm({ ...transferForm, amount: e.target.value })}
                    required
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-zinc-500 min-h-[40px]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={accounts.length < 2}
                  className="w-full mt-2 py-2.5 bg-zinc-800 border border-zinc-700 text-white font-bold text-xs rounded-xl hover:bg-zinc-750 disabled:opacity-40 transition-all min-h-[42px]"
                >
                  Execute Wire Transfer
                </button>
              </form>
            </div>
          </div>
        )}

        {/* DESK 2: ACCOUNT DESK */}
        {activeTab === 'accounts' && (
          <div className="space-y-4">
            {/* Account Origination Form */}
            <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-5">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-4 pb-2 border-b border-zinc-800">
                Originate New Bank Account
              </h3>
              <form onSubmit={handleOpenAccount} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Client KYC Record</label>
                  <select
                    value={openAccountForm.customer_id}
                    onChange={e => setOpenAccountForm({ ...openAccountForm, customer_id: e.target.value })}
                    required
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white min-h-[40px]"
                  >
                    {customers.map(c => (
                      <option key={c.customer_id} value={c.customer_id}>
                        {c.first_name} {c.last_name} (ID: {c.customer_id})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Operating Branch</label>
                  <select
                    value={openAccountForm.branch_id}
                    onChange={e => setOpenAccountForm({ ...openAccountForm, branch_id: e.target.value })}
                    required
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white min-h-[40px]"
                  >
                    {branches.map(b => (
                      <option key={b.branch_id} value={b.branch_id}>
                        {b.branch_name} ({b.branch_code})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Account Class</label>
                  <select
                    value={openAccountForm.account_type}
                    onChange={e => setOpenAccountForm({ ...openAccountForm, account_type: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white min-h-[40px]"
                  >
                    <option value="SAVINGS">Savings Account</option>
                    <option value="CHECKING">Checking Account</option>
                    <option value="FIXED_DEPOSIT">Fixed Deposit</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Opening Balance ($)</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min="0"
                      value={openAccountForm.initial_deposit}
                      onChange={e => setOpenAccountForm({ ...openAccountForm, initial_deposit: e.target.value })}
                      required
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white font-mono min-h-[40px]"
                    />
                    <button
                      type="submit"
                      disabled={customers.length === 0 || branches.length === 0}
                      className="px-4 bg-white text-black font-bold text-xs rounded-xl hover:bg-zinc-200 disabled:opacity-40 min-h-[40px]"
                    >
                      Originate
                    </button>
                  </div>
                </div>
              </form>
            </div>

            {/* Account Search & Table */}
            <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl overflow-hidden">
              <div className="p-3.5 border-b border-zinc-800 flex justify-between items-center gap-3">
                <div className="flex items-center gap-2 text-xs text-zinc-400">
                  <Search className="w-3.5 h-3.5 text-zinc-500" />
                  <input
                    type="text"
                    placeholder="Search by account number or customer name..."
                    value={accountSearch}
                    onChange={e => setAccountSearch(e.target.value)}
                    className="bg-transparent border-none text-xs text-white placeholder-zinc-500 focus:outline-none w-64"
                  />
                </div>
                <div className="text-[11px] font-mono text-zinc-500">
                  {filteredAccounts.length} accounts found
                </div>
              </div>

              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-950 border-b border-zinc-800 text-zinc-500 uppercase font-mono text-[10px]">
                  <tr>
                    <th className="p-3.5">Account Number</th>
                    <th className="p-3.5">Customer Name</th>
                    <th className="p-3.5">Branch</th>
                    <th className="p-3.5">Type</th>
                    <th className="p-3.5">Ledger Balance</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-850">
                  {filteredAccounts.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="p-8 text-center text-zinc-500">
                        No matching accounts found.
                      </td>
                    </tr>
                  ) : (
                    filteredAccounts.map(a => (
                      <tr key={a.account_number} className="hover:bg-zinc-800/40">
                        <td className="p-3.5 font-mono font-semibold text-white">{a.account_number}</td>
                        <td className="p-3.5 text-zinc-300 font-medium">{a.customer_name}</td>
                        <td className="p-3.5 text-zinc-400">{a.branch_name}</td>
                        <td className="p-3.5 font-mono text-[11px] text-zinc-400">{a.account_type}</td>
                        <td className="p-3.5 font-mono font-bold text-white">
                          ${Number(a.balance).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="p-3.5">
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono border border-zinc-700 bg-zinc-800 text-zinc-300">
                            {a.status}
                          </span>
                        </td>
                        <td className="p-3.5 text-zinc-500">{new Date(a.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* DESK 3: CUSTOMER KYC */}
        {activeTab === 'customers' && (
          <div className="space-y-4">
            <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-5">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-4 pb-2 border-b border-zinc-800">
                Customer KYC Onboarding
              </h3>
              <form onSubmit={handleCreateCustomer} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">First Name</label>
                  <input
                    type="text"
                    placeholder="Jane"
                    value={customerForm.first_name}
                    onChange={e => setCustomerForm({ ...customerForm, first_name: e.target.value })}
                    required
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white min-h-[40px]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Last Name</label>
                  <input
                    type="text"
                    placeholder="Doe"
                    value={customerForm.last_name}
                    onChange={e => setCustomerForm({ ...customerForm, last_name: e.target.value })}
                    required
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white min-h-[40px]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Email</label>
                  <input
                    type="email"
                    placeholder="jane.doe@example.com"
                    value={customerForm.email}
                    onChange={e => setCustomerForm({ ...customerForm, email: e.target.value })}
                    required
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white min-h-[40px]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Phone</label>
                  <input
                    type="text"
                    placeholder="+1-555-0182"
                    value={customerForm.phone}
                    onChange={e => setCustomerForm({ ...customerForm, phone: e.target.value })}
                    required
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white min-h-[40px]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">National ID / Passport</label>
                  <input
                    type="text"
                    placeholder="NAT-998811"
                    value={customerForm.national_id}
                    onChange={e => setCustomerForm({ ...customerForm, national_id: e.target.value })}
                    required
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white font-mono min-h-[40px]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Date of Birth</label>
                  <input
                    type="date"
                    value={customerForm.date_of_birth}
                    onChange={e => setCustomerForm({ ...customerForm, date_of_birth: e.target.value })}
                    required
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white min-h-[40px]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Residential Address</label>
                  <input
                    type="text"
                    placeholder="100 Wall Street, Suite 50"
                    value={customerForm.address}
                    onChange={e => setCustomerForm({ ...customerForm, address: e.target.value })}
                    required
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white min-h-[40px]"
                  />
                </div>
                <div className="sm:col-span-4">
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-white text-black font-bold text-xs rounded-xl hover:bg-zinc-200 min-h-[42px]"
                  >
                    Register Verified Client
                  </button>
                </div>
              </form>
            </div>

            {/* Customers Table */}
            <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-950 border-b border-zinc-800 text-zinc-500 uppercase font-mono text-[10px]">
                  <tr>
                    <th className="p-3.5">ID</th>
                    <th className="p-3.5">Client Full Name</th>
                    <th className="p-3.5">Email</th>
                    <th className="p-3.5">Telephone</th>
                    <th className="p-3.5">Govt National ID</th>
                    <th className="p-3.5">Address</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-850">
                  {customers.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="p-8 text-center text-zinc-500">
                        No clients registered yet.
                      </td>
                    </tr>
                  ) : (
                    customers.map(c => (
                      <tr key={c.customer_id} className="hover:bg-zinc-800/40">
                        <td className="p-3.5 font-mono text-zinc-500">#{c.customer_id}</td>
                        <td className="p-3.5 font-semibold text-white">{c.first_name} {c.last_name}</td>
                        <td className="p-3.5 text-zinc-300">{c.email}</td>
                        <td className="p-3.5 text-zinc-400">{c.phone}</td>
                        <td className="p-3.5 font-mono text-zinc-200">{c.national_id}</td>
                        <td className="p-3.5 text-zinc-400">{c.address}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* DESK 4: AUDIT LEDGER */}
        {activeTab === 'ledger' && (
          <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl overflow-hidden">
            <div className="p-3.5 border-b border-zinc-800 flex justify-between items-center gap-3">
              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <Search className="w-3.5 h-3.5 text-zinc-500" />
                <input
                  type="text"
                  placeholder="Filter by account or transaction type..."
                  value={ledgerSearch}
                  onChange={e => setLedgerSearch(e.target.value)}
                  className="bg-transparent border-none text-xs text-white placeholder-zinc-500 focus:outline-none w-64"
                />
              </div>
              <button
                onClick={loadAllData}
                className="px-3 py-1.5 text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg"
              >
                Refresh
              </button>
            </div>

            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-950 border-b border-zinc-800 text-zinc-500 uppercase font-mono text-[10px]">
                <tr>
                  <th className="p-3.5">Txn ID</th>
                  <th className="p-3.5">Account Number</th>
                  <th className="p-3.5">Type</th>
                  <th className="p-3.5">Amount</th>
                  <th className="p-3.5">Balance Snapshot</th>
                  <th className="p-3.5">Audit Note</th>
                  <th className="p-3.5">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-850">
                {filteredTransactions.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="p-8 text-center text-zinc-500">
                      No matching transactions found.
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map(t => {
                    const isCredit = t.transaction_type === 'DEPOSIT' || t.transaction_type === 'TRANSFER_IN'
                    return (
                      <tr key={t.transaction_id} className="hover:bg-zinc-800/40">
                        <td className="p-3.5 font-mono text-zinc-500">#{t.transaction_id}</td>
                        <td className="p-3.5 font-mono text-white">{t.account_number}</td>
                        <td className="p-3.5">
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono border border-zinc-700 bg-zinc-800 text-zinc-200">
                            {t.transaction_type}
                          </span>
                        </td>
                        <td className="p-3.5 font-mono font-bold text-white">
                          {isCredit ? '+' : '-'}${Number(t.amount).toFixed(2)}
                        </td>
                        <td className="p-3.5 font-mono text-zinc-400">${Number(t.balance_after).toFixed(2)}</td>
                        <td className="p-3.5 text-zinc-300">{t.description || 'Ledger Entry'}</td>
                        <td className="p-3.5 text-zinc-500">{new Date(t.transaction_date).toLocaleString()}</td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* DESK 5: LOAN UNDERWRITING */}
        {activeTab === 'loans' && (
          <div className="space-y-4">
            <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-5">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-4 pb-2 border-b border-zinc-800">
                Originate Loan Application
              </h3>
              <form onSubmit={handleApplyLoan} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Borrower</label>
                  <select
                    value={loanForm.customer_id}
                    onChange={e => setLoanForm({ ...loanForm, customer_id: e.target.value })}
                    required
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white min-h-[40px]"
                  >
                    {customers.map(c => (
                      <option key={c.customer_id} value={c.customer_id}>
                        {c.first_name} {c.last_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Branch</label>
                  <select
                    value={loanForm.branch_id}
                    onChange={e => setLoanForm({ ...loanForm, branch_id: e.target.value })}
                    required
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white min-h-[40px]"
                  >
                    {branches.map(b => (
                      <option key={b.branch_id} value={b.branch_id}>
                        {b.branch_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Loan Category</label>
                  <select
                    value={loanForm.loan_type}
                    onChange={e => setLoanForm({ ...loanForm, loan_type: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white min-h-[40px]"
                  >
                    <option value="PERSONAL">Personal Loan</option>
                    <option value="HOME">Home Mortgage</option>
                    <option value="EDUCATION">Education Loan</option>
                    <option value="AUTO">Auto Loan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Principal ($)</label>
                  <input
                    type="number"
                    min="500"
                    value={loanForm.amount}
                    onChange={e => setLoanForm({ ...loanForm, amount: e.target.value })}
                    required
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white font-mono min-h-[40px]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Rate (%)</label>
                  <input
                    type="number"
                    min="1"
                    step="0.25"
                    value={loanForm.interest_rate}
                    onChange={e => setLoanForm({ ...loanForm, interest_rate: e.target.value })}
                    required
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white font-mono min-h-[40px]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Term (Months)</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min="6"
                      value={loanForm.duration_months}
                      onChange={e => setLoanForm({ ...loanForm, duration_months: e.target.value })}
                      required
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white font-mono min-h-[40px]"
                    />
                    <button
                      type="submit"
                      className="px-4 bg-white text-black font-bold text-xs rounded-xl hover:bg-zinc-200 min-h-[40px]"
                    >
                      File
                    </button>
                  </div>
                </div>
              </form>
            </div>

            {/* Loans Table */}
            <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-950 border-b border-zinc-800 text-zinc-500 uppercase font-mono text-[10px]">
                  <tr>
                    <th className="p-3.5">Contract ID</th>
                    <th className="p-3.5">Borrower</th>
                    <th className="p-3.5">Category</th>
                    <th className="p-3.5">Principal</th>
                    <th className="p-3.5">Interest</th>
                    <th className="p-3.5">Duration</th>
                    <th className="p-3.5">Underwriting Status</th>
                    <th className="p-3.5">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-850">
                  {loans.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="p-8 text-center text-zinc-500">
                        No active loan contracts.
                      </td>
                    </tr>
                  ) : (
                    loans.map(l => (
                      <tr key={l.loan_id} className="hover:bg-zinc-800/40">
                        <td className="p-3.5 font-mono text-zinc-500">#{l.loan_id}</td>
                        <td className="p-3.5 font-semibold text-white">{l.customer_name}</td>
                        <td className="p-3.5 text-zinc-400">{l.loan_type}</td>
                        <td className="p-3.5 font-mono font-bold text-white">
                          ${Number(l.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="p-3.5 font-mono text-zinc-300">{l.interest_rate}%</td>
                        <td className="p-3.5 text-zinc-400">{l.duration_months} mo</td>
                        <td className="p-3.5">
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono border border-zinc-700 bg-zinc-800 text-zinc-300">
                            {l.status}
                          </span>
                        </td>
                        <td className="p-3.5">
                          {l.status === 'PENDING' ? (
                            <button
                              onClick={() => handleApproveLoan(l.loan_id)}
                              className="px-3 py-1 bg-white text-black font-bold rounded-lg text-[11px] hover:bg-zinc-200"
                            >
                              Approve
                            </button>
                          ) : (
                            <span className="text-zinc-600">&mdash;</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* DESK 6: CARD ISSUANCE */}
        {activeTab === 'cards' && (
          <div className="space-y-4">
            <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-5">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-4 pb-2 border-b border-zinc-800">
                Issue Payment Card
              </h3>
              <form onSubmit={handleIssueCard} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Account</label>
                  <select
                    value={cardForm.account_number}
                    onChange={e => setCardForm({ ...cardForm, account_number: e.target.value })}
                    required
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white min-h-[40px]"
                  >
                    {accounts.map(a => (
                      <option key={a.account_number} value={a.account_number}>
                        {a.account_number} ({a.customer_name})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Card Type</label>
                  <select
                    value={cardForm.card_type}
                    onChange={e => setCardForm({ ...cardForm, card_type: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white min-h-[40px]"
                  >
                    <option value="DEBIT">Debit Card (Visa)</option>
                    <option value="CREDIT">Credit Card (Mastercard)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Daily Limit ($)</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min="500"
                      value={cardForm.daily_limit}
                      onChange={e => setCardForm({ ...cardForm, daily_limit: e.target.value })}
                      required
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white font-mono min-h-[40px]"
                    />
                    <button
                      type="submit"
                      className="px-4 bg-white text-black font-bold text-xs rounded-xl hover:bg-zinc-200 min-h-[40px]"
                    >
                      Issue
                    </button>
                  </div>
                </div>
              </form>
            </div>

            {/* Cards Table */}
            <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-950 border-b border-zinc-800 text-zinc-500 uppercase font-mono text-[10px]">
                  <tr>
                    <th className="p-3.5">ID</th>
                    <th className="p-3.5">Account Number</th>
                    <th className="p-3.5">Card Number</th>
                    <th className="p-3.5">Type</th>
                    <th className="p-3.5">Expiry</th>
                    <th className="p-3.5">Limit</th>
                    <th className="p-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-850">
                  {cards.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="p-8 text-center text-zinc-500">
                        No cards issued.
                      </td>
                    </tr>
                  ) : (
                    cards.map(c => (
                      <tr key={c.card_id} className="hover:bg-zinc-800/40">
                        <td className="p-3.5 font-mono text-zinc-500">#{c.card_id}</td>
                        <td className="p-3.5 font-mono text-zinc-400">{c.account_number}</td>
                        <td className="p-3.5 font-mono font-semibold text-white tracking-widest">{c.card_number}</td>
                        <td className="p-3.5 font-mono text-zinc-300">{c.card_type}</td>
                        <td className="p-3.5 font-mono text-zinc-400">{c.expiry_date}</td>
                        <td className="p-3.5 font-mono text-white">${Number(c.daily_limit).toFixed(2)}</td>
                        <td className="p-3.5">
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono border border-zinc-700 bg-zinc-800 text-zinc-300">
                            {c.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* DESK 7: BRANCH NETWORK & STAFF */}
        {activeTab === 'branches' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Branch Form */}
              <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-5 space-y-3">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider pb-2 border-b border-zinc-800">
                  Register Bank Branch
                </h3>
                <form onSubmit={handleCreateBranch} className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Code (BR001)"
                      value={branchForm.branch_code}
                      onChange={e => setBranchForm({ ...branchForm, branch_code: e.target.value })}
                      required
                      className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white min-h-[40px]"
                    />
                    <input
                      type="text"
                      placeholder="City"
                      value={branchForm.city}
                      onChange={e => setBranchForm({ ...branchForm, city: e.target.value })}
                      required
                      className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white min-h-[40px]"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Branch Name"
                    value={branchForm.branch_name}
                    onChange={e => setBranchForm({ ...branchForm, branch_name: e.target.value })}
                    required
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white min-h-[40px]"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Address"
                      value={branchForm.address}
                      onChange={e => setBranchForm({ ...branchForm, address: e.target.value })}
                      required
                      className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white min-h-[40px]"
                    />
                    <input
                      type="text"
                      placeholder="Telephone"
                      value={branchForm.phone}
                      onChange={e => setBranchForm({ ...branchForm, phone: e.target.value })}
                      required
                      className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white min-h-[40px]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 bg-white text-black font-bold text-xs rounded-xl hover:bg-zinc-200 min-h-[42px]"
                  >
                    Create Branch Record
                  </button>
                </form>
              </div>

              {/* Staff Form */}
              <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-5 space-y-3">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider pb-2 border-b border-zinc-800">
                  Onboard Bank Staff
                </h3>
                <form onSubmit={handleCreateEmployee} className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={employeeForm.branch_id}
                      onChange={e => setEmployeeForm({ ...employeeForm, branch_id: e.target.value })}
                      required
                      className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white min-h-[40px]"
                    >
                      {branches.map(b => (
                        <option key={b.branch_id} value={b.branch_id}>
                          {b.branch_name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={employeeForm.role}
                      onChange={e => setEmployeeForm({ ...employeeForm, role: e.target.value })}
                      className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white min-h-[40px]"
                    >
                      <option value="MANAGER">Branch Manager</option>
                      <option value="TELLER">Teller</option>
                      <option value="LOAN_OFFICER">Loan Officer</option>
                      <option value="AUDITOR">Auditor</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="First Name"
                      value={employeeForm.first_name}
                      onChange={e => setEmployeeForm({ ...employeeForm, first_name: e.target.value })}
                      required
                      className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white min-h-[40px]"
                    />
                    <input
                      type="text"
                      placeholder="Last Name"
                      value={employeeForm.last_name}
                      onChange={e => setEmployeeForm({ ...employeeForm, last_name: e.target.value })}
                      required
                      className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white min-h-[40px]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Employee ID (optional, e.g. EMP002)"
                      value={employeeForm.employee_code}
                      onChange={e => setEmployeeForm({ ...employeeForm, employee_code: e.target.value.toUpperCase() })}
                      className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white font-mono min-h-[40px]"
                    />
                    <input
                      type="password"
                      placeholder="Login Password (min 4 chars)"
                      minLength={4}
                      value={employeeForm.password}
                      onChange={e => setEmployeeForm({ ...employeeForm, password: e.target.value })}
                      required
                      className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white min-h-[40px]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="email"
                      placeholder="Email"
                      value={employeeForm.email}
                      onChange={e => setEmployeeForm({ ...employeeForm, email: e.target.value })}
                      required
                      className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white min-h-[40px]"
                    />
                    <input
                      type="number"
                      min="20000"
                      value={employeeForm.salary}
                      onChange={e => setEmployeeForm({ ...employeeForm, salary: e.target.value })}
                      required
                      className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white font-mono min-h-[40px]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={branches.length === 0}
                    className="w-full py-2.5 bg-zinc-800 border border-zinc-700 text-white font-bold text-xs rounded-xl hover:bg-zinc-750 disabled:opacity-40 min-h-[42px]"
                  >
                    Onboard Employee
                  </button>
                </form>
              </div>
            </div>

            {/* Branches Table */}
            <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-950 border-b border-zinc-800 text-zinc-500 uppercase font-mono text-[10px]">
                  <tr>
                    <th className="p-3.5">Code</th>
                    <th className="p-3.5">Branch Name</th>
                    <th className="p-3.5">City</th>
                    <th className="p-3.5">Address</th>
                    <th className="p-3.5">Phone</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-850">
                  {branches.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="p-8 text-center text-zinc-500">
                        No branches registered yet.
                      </td>
                    </tr>
                  ) : (
                    branches.map(b => (
                      <tr key={b.branch_id} className="hover:bg-zinc-800/40">
                        <td className="p-3.5 font-mono font-semibold text-white">{b.branch_code}</td>
                        <td className="p-3.5 font-medium text-white">{b.branch_name}</td>
                        <td className="p-3.5 text-zinc-400">{b.city}</td>
                        <td className="p-3.5 text-zinc-400">{b.address}</td>
                        <td className="p-3.5 text-zinc-400">{b.phone}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Employees Table */}
            <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-950 border-b border-zinc-800 text-zinc-500 uppercase font-mono text-[10px]">
                  <tr>
                    <th className="p-3.5">Employee ID</th>
                    <th className="p-3.5">Name</th>
                    <th className="p-3.5">Branch</th>
                    <th className="p-3.5">Role</th>
                    <th className="p-3.5">Email</th>
                    <th className="p-3.5">Salary</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-850">
                  {employees.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="p-8 text-center text-zinc-500">
                        No staff records found.
                      </td>
                    </tr>
                  ) : (
                    employees.map(e => (
                      <tr key={e.employee_id} className="hover:bg-zinc-800/40">
                        <td className="p-3.5 font-mono font-semibold text-white">{e.employee_code} <span className="text-zinc-600 font-normal">(#{e.employee_id})</span></td>
                        <td className="p-3.5 font-semibold text-white">
                          {e.first_name} {e.last_name}
                        </td>
                        <td className="p-3.5 text-zinc-400">{e.branch_name}</td>
                        <td className="p-3.5 font-mono text-zinc-300">{e.role}</td>
                        <td className="p-3.5 text-zinc-400">{e.email}</td>
                        <td className="p-3.5 font-mono text-white">${Number(e.salary).toLocaleString()}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>
      )}
    </div>
  )
}
