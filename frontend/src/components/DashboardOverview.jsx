import React from 'react'
import {
  ArrowLeftRight,
  Wallet,
  Users,
  Landmark,
  CreditCard,
  Building2,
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

  const quickDesks = [
    { id: 'teller', label: 'Teller Counter', desc: 'Deposits, withdrawals & wires', icon: ArrowLeftRight },
    { id: 'accounts', label: 'Account Desk', desc: 'Open & manage deposit accounts', icon: Wallet },
    { id: 'customers', label: 'Customer KYC', desc: 'Register & verify clients', icon: Users },
    { id: 'loans', label: 'Loan Underwriting', desc: 'Process & approve credit', icon: Landmark },
    { id: 'cards', label: 'Card Issuance', desc: 'Issue debit & credit cards', icon: CreditCard },
    { id: 'branches', label: 'Branch & Staff', desc: 'Branches & employee IDs', icon: Building2 },
  ]

  return (
    <div className="space-y-6">
      {/* Welcome Overview Strip */}
      <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="space-y-1">
          <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
            Operations Dashboard &bull; {activeOperator.branch_name || 'Main Branch'}
          </div>
          <h2 className="text-xl font-bold text-white tracking-tight">
            Welcome back, {activeOperator.first_name} {activeOperator.last_name}
          </h2>
          <p className="text-xs text-zinc-400">
            Signed in with ID <span className="font-mono text-white">{activeOperator.employee_code}</span> ({activeOperator.role}). Select an operational desk or review live branch activity below.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => onNavigate('teller')}
            className="px-4 py-2.5 bg-white text-black font-bold text-xs rounded-xl hover:bg-zinc-200 transition-colors flex items-center gap-1.5"
          >
            <span>Open Teller Desk</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onNavigate('ledger')}
            className="px-4 py-2.5 bg-zinc-950 border border-zinc-800 text-zinc-200 font-semibold text-xs rounded-xl hover:border-zinc-600 hover:text-white transition-colors flex items-center gap-1.5"
          >
            <ReceiptText className="w-3.5 h-3.5" />
            <span>Full Ledger</span>
          </button>
        </div>
      </div>

      {/* Quick Operations Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {quickDesks.map((desk) => {
          const Icon = desk.icon
          return (
            <button
              key={desk.id}
              onClick={() => onNavigate(desk.id)}
              className="group text-left bg-zinc-900/50 hover:bg-zinc-900 border border-zinc-800 hover:border-zinc-600 rounded-2xl p-4 transition-all flex items-center justify-between"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-zinc-950 border border-zinc-800 group-hover:border-zinc-600 flex items-center justify-center text-white">
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white">{desk.label}</div>
                  <div className="text-[11px] text-zinc-500 mt-0.5">{desk.desc}</div>
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-zinc-600 group-hover:text-white transition-colors" />
            </button>
          )
        })}
      </div>

      {/* Bottom Split: Recent Ledger + Pending Approvals / Top Accounts */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Recent Transactions */}
        <div className="lg:col-span-3 bg-zinc-900/60 border border-zinc-800 rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-zinc-800 flex items-center justify-between">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">Recent Ledger Activity</h3>
            <button
              onClick={() => onNavigate('ledger')}
              className="text-[11px] font-mono text-zinc-400 hover:text-white"
            >
              View all &rarr;
            </button>
          </div>
          <div className="divide-y divide-zinc-850">
            {recentTxns.length === 0 ? (
              <div className="p-8 text-center text-xs text-zinc-500">
                No ledger entries posted yet. Use the Teller Counter to process transactions.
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

        {/* Pending Loans & Active Summary */}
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
