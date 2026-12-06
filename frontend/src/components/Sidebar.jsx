import React from 'react'
import {
  Landmark,
  LayoutDashboard,
  ArrowLeftRight,
  Wallet,
  Users,
  ReceiptText,
  CreditCard,
  Building2,
  RefreshCw,
  LogOut,
  BadgeCheck,
  X,
} from 'lucide-react'

const NAV_GROUPS = [
  {
    title: 'Overview',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    ],
  },
  {
    title: 'Front Office',
    items: [
      { id: 'teller', label: 'Teller Counter', icon: ArrowLeftRight },
      { id: 'accounts', label: 'Account Desk', icon: Wallet },
      { id: 'customers', label: 'Customer KYC', icon: Users },
    ],
  },
  {
    title: 'Ledger & Credit',
    items: [
      { id: 'ledger', label: 'Audit Ledger', icon: ReceiptText },
      { id: 'loans', label: 'Loan Underwriting', icon: Landmark },
      { id: 'cards', label: 'Card Issuance', icon: CreditCard },
    ],
  },
  {
    title: 'Administration',
    items: [
      { id: 'branches', label: 'Branch & Staff', icon: Building2 },
    ],
  },
]

export const DESK_META = {
  dashboard: { title: 'Operations Dashboard', subtitle: 'Branch metrics, recent ledger postings, and pending approvals' },
  teller: { title: 'Teller Counter', subtitle: 'Process cash deposits, withdrawals, and ACID wire transfers' },
  accounts: { title: 'Account Desk', subtitle: 'Originate customer accounts and inspect cleared balances' },
  customers: { title: 'Customer KYC', subtitle: 'Register verified clients and inspect identity records' },
  ledger: { title: 'Audit Ledger', subtitle: 'Search immutable double-entry transaction history' },
  loans: { title: 'Loan Underwriting', subtitle: 'Originate loan applications and approve credit contracts' },
  cards: { title: 'Card Issuance', subtitle: 'Issue debit and credit instruments linked to deposit accounts' },
  branches: { title: 'Branch & Staff', subtitle: 'Manage physical branches and employee login credentials' },
}

export default function Sidebar({
  activeTab,
  onSelectTab,
  activeOperator,
  syncing,
  onSync,
  onLogout,
  mobileOpen,
  onCloseMobile,
}) {
  const operatorName = activeOperator
    ? `${activeOperator.first_name} ${activeOperator.last_name}`
    : 'Staff'

  const handleSelect = (id) => {
    onSelectTab(id)
    if (onCloseMobile) onCloseMobile()
  }

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 lg:hidden"
        />
      )}

      {/* Sidebar Rail */}
      <aside
        className={`fixed top-0 left-0 bottom-0 w-64 bg-[#09090b] border-r border-zinc-800/90 z-50 flex flex-col transition-transform duration-200 ease-out ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="px-5 py-5 border-b border-zinc-800/80 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-zinc-900 border border-zinc-700 flex items-center justify-center">
              <Landmark className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="text-xs font-bold tracking-widest uppercase text-white font-mono">
                Demo Bank
              </div>
              <div className="text-[10px] font-mono text-zinc-500">
                Employee Terminal
              </div>
            </div>
          </div>

          <button
            onClick={onCloseMobile}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-900 lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Grouped Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="space-y-1">
              <div className="px-3 text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                {group.title}
              </div>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon
                  const isActive = activeTab === item.id
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleSelect(item.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                        isActive
                          ? 'bg-white text-black font-semibold shadow-sm'
                          : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Operator Footer Card */}
        {activeOperator && (
          <div className="p-3 border-t border-zinc-800/80 space-y-2.5 bg-zinc-950/60">
            <div className="p-3 rounded-xl bg-zinc-900/70 border border-zinc-800 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-white text-black font-bold">
                  <BadgeCheck className="w-3 h-3" />
                  {activeOperator.employee_code}
                </span>
                <span className="text-[10px] font-mono text-zinc-400">
                  {activeOperator.role}
                </span>
              </div>
              <div className="text-xs font-semibold text-white truncate">
                {operatorName}
              </div>
              <div className="text-[11px] text-zinc-500 truncate">
                {activeOperator.branch_name || 'Main Branch'}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={onSync}
                className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-zinc-600 text-[11px] text-zinc-300 hover:text-white transition-colors"
              >
                <RefreshCw className={`w-3 h-3 ${syncing ? 'animate-spin' : ''}`} />
                <span>Sync</span>
              </button>
              <button
                onClick={onLogout}
                className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-white text-black hover:bg-zinc-200 text-[11px] font-bold transition-colors"
              >
                <LogOut className="w-3 h-3" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        )}
      </aside>
    </>
  )
}
