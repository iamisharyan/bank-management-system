import React from 'react'
import {
  ArrowLeftRight,
  Wallet,
  Users,
  Landmark,
  ReceiptText,
  ArrowUpRight,
  CheckCircle2,
} from 'lucide-react'

export default function DashboardOverview({
  activeOperator,
  stats,
  transactions,
  loans,
  accounts,
  onNavigate,
  onApproveLoan,
}) {
  const recentTxns = transactions.slice(0, 6)
  const pendingLoans = loans.filter((l) => l.status === 'PENDING')

  const kpiCards = [
    {
      label: 'Vault Total',
      value: `$${Number(stats.total_deposits).toLocaleString(undefined, { minimumFractionDigits: 0 })}`,
    },
    { label: 'Accounts', value: stats.total_accounts },
    { label: 'Clients', value: stats.total_customers },
    { label: 'Active Loans', value: stats.total_loans },
    { label: 'Branches', value: stats.total_branches },
    { label: 'Personnel', value: stats.total_employees },
  ]

  const quickActions = [
    { id: 'teller', label: 'Teller Counter', icon: ArrowLeftRight },
    { id: 'accounts', label: 'Open Account', icon: Wallet },
    { id: 'customers', label: 'Register Client', icon: Users },
    { id: 'loans', label: 'Underwrite Loan', icon: Landmark },
  ]

  return (
    <div className="space-y-6">
      {/* Welcome Overview Banner */}
      <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="space-y-1">
          <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
            {activeOperator.branch_name || 'Main Branch'} &bull; {activeOperator.role}
          </div>
          <h2 className="text-xl font-bold text-white tracking-tight">
            Welcome back, {activeOperator.first_name} {activeOperator.last_name}
          </h2>
          <p className="text-xs text-zinc-400">
            Active operator <span className="font-mono text-white">{activeOperator.employee_code}</span>. Use the left sidebar to switch desks or trigger a quick action below.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {quickActions.map((action) => {
            const Icon = action.icon
            const isPrimary = action.id === 'teller'
            return (
              <button
                key={action.id}
                onClick={() => onNavigate(action.id)}
                className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                  isPrimary
                    ? 'bg-white text-black font-bold hover:bg-zinc-200'
                    : 'bg-zinc-950 border border-zinc-800 text-zinc-200 hover:border-zinc-600 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{action.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Live Bank Metrics Strip (scoped cleanly to Overview) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {kpiCards.map((card) => (
          <div key={card.label} className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-4">
            <div className="text-[11px] font-medium text-zinc-500">{card.label}</div>
            <div className="mt-1.5 font-mono text-lg font-bold text-white tracking-tight">
              {card.value}
            </div>
          </div>
        ))}
      </div>

      {/* Activity & Approval Queues */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Recent Transactions */}
        <div className="lg:col-span-3 bg-zinc-900/60 border border-zinc-800 rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-zinc-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ReceiptText className="w-3.5 h-3.5 text-zinc-400" />
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">Recent Ledger Activity</h3>
            </div>
            <button
              onClick={() => onNavigate('ledger')}
              className="text-[11px] font-mono text-zinc-400 hover:text-white flex items-center gap-1"
            >
              <span>View all</span>
              <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>
          <div className="divide-y divide-zinc-850">
            {recentTxns.length === 0 ? (
              <div className="p-8 text-center text-xs text-zinc-500">
                No ledger entries posted yet. Open Teller Counter from the sidebar to process transactions.
              </div>
            ) : (
              recentTxns.map((t) => {
                const isCredit = t.transaction_type === 'DEPOSIT' || t.transaction_type === 'TRANSFER_IN'
                return (
                  <div key={t.transaction_id} className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-zinc-800/30">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-white">{t.account_number}</span>
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-mono border border-zinc-700 bg-zinc-800 text-zinc-300">
                          {t.transaction_type}
                        </span>
                      </div>
                      <div className="text-[11px] text-zinc-500 truncate mt-0.5">
                        {t.description || 'Ledger entry'}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono text-xs font-bold text-white">
                        {isCredit ? '+' : '-'}${Number(t.amount).toFixed(2)}
                      </div>
                      <div className="font-mono text-[10px] text-zinc-500">
                        Bal: ${Number(t.balance_after).toFixed(2)}
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>

        {/* Pending Loans Queue */}
        <div className="lg:col-span-2 bg-zinc-900/60 border border-zinc-800 rounded-2xl overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-zinc-800 flex items-center justify-between">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">Pending Loan Queue</h3>
            <span className="px-2 py-0.5 rounded-full bg-zinc-800 border border-zinc-700 text-[10px] font-mono text-zinc-300">
              {pendingLoans.length}
            </span>
          </div>

          <div className="divide-y divide-zinc-850 flex-1">
            {pendingLoans.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <CheckCircle2 className="w-5 h-5 text-zinc-600 mx-auto" />
                <div className="text-xs text-zinc-500">No pending loan underwriting requests.</div>
                <div className="text-[11px] font-mono text-zinc-600">
                  {accounts.length} active deposit accounts &bull; {stats.total_branches} branches
                </div>
              </div>
            ) : (
              pendingLoans.slice(0, 5).map((l) => (
                <div key={l.loan_id} className="px-5 py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-white">{l.customer_name}</div>
                    <div className="text-[11px] font-mono text-zinc-500">
                      {l.loan_type} &bull; ${Number(l.amount).toLocaleString()} &bull; {l.duration_months}m
                    </div>
                  </div>
                  <button
                    onClick={() => onApproveLoan(l.loan_id)}
                    className="px-3 py-1.5 bg-white text-black font-bold text-[11px] rounded-lg hover:bg-zinc-200 shrink-0"
                  >
                    Approve
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
