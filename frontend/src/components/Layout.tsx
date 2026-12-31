import React, { useState } from 'react';
import {
  Activity,
  BarChart2,
  Bell,
  Bot,
  Brain,
  Briefcase,
  FlaskConical,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldAlert,
  TrendingUp,
  X,
} from 'lucide-react';
import { api, formatTime } from '../api/client';
import { AiCopilotDrawer } from './AiCopilotDrawer';
import { AlertItem, DashboardSummary, NavTab, User } from '../types';

interface LayoutProps {
  user: User;
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  summary: DashboardSummary | null;
  onLogout: () => void;
  onRefreshDashboard: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'markets', label: 'Markets', icon: TrendingUp },
  { id: 'analysis', label: 'AI Analysis', icon: Brain },
  { id: 'positions', label: 'Positions', icon: Briefcase },
  { id: 'trades', label: 'Trades', icon: History },
  { id: 'performance', label: 'Performance', icon: BarChart2 },
  { id: 'backtest', label: 'Backtest', icon: FlaskConical },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const Layout: React.FC<LayoutProps> = ({
  user,
  activeTab,
  onTabChange,
  summary,
  onLogout,
  onRefreshDashboard,
  children,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [alertsList, setAlertsList] = useState<AlertItem[]>([]);
  const [switchingBroker, setSwitchingBroker] = useState(false);

  const mode = summary?.mode || 'PAPER';
  const status = summary?.system_status || 'ACTIVE';
  const unreadCount = summary?.unread_alerts_count || 0;
  const activeBrokerId = summary?.active_broker || 'alpaca';
  const brokerProviders = summary?.broker_providers || [
    { id: 'alpaca', name: 'Alpaca Markets', supports_short_crypto: false },
    { id: 'oanda', name: 'OANDA (v20 API)', supports_short_crypto: true },
    { id: 'kraken', name: 'Kraken Pro (Spot & Margin)', supports_short_crypto: true },
    { id: 'ibkr', name: 'Interactive Brokers (IBKR)', supports_short_crypto: true },
    { id: 'tradier', name: 'Tradier Brokerage', supports_short_crypto: false },
    { id: 'coinbase', name: 'Coinbase Advanced Trade', supports_short_crypto: false },
    { id: 'binance', name: 'Binance Futures / Testnet', supports_short_crypto: true },
    { id: 'custom_webhook', name: 'Any Other Broker (Bridge)', supports_short_crypto: true },
  ];

  const handleQuickBrokerChange = async (nextBroker: string) => {
    setSwitchingBroker(true);
    try {
      await api.selectBroker(nextBroker);
      await onRefreshDashboard();
    } catch {
      // handled on Settings page if needed
    } finally {
      setSwitchingBroker(false);
    }
  };

  const openAlertsDrawer = async () => {
    setAlertsOpen((prev) => !prev);
    try {
      const res = await api.alerts(30);
      setAlertsList(res.alerts || []);
    } catch {
      // ignore
    }
  };

  const markAllRead = async () => {
    await api.markAlertsRead();
    setAlertsList((prev) => prev.map((a) => ({ ...a, is_read: true })));
    onRefreshDashboard();
  };

  const statusBadge = () => {
    if (status === 'EMERGENCY_STOP' || status === 'HALTED_DRAWDOWN' || status === 'DAILY_LIMIT_STOP') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-red-500/40 bg-red-500/15 px-2.5 py-1 text-xs font-semibold text-red-400">
          <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
          {status.replace(/_/g, ' ')}
        </span>
      );
    }
    if (status === 'PROFIT_TARGET_HIT') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/50 bg-emerald-500/20 px-2.5 py-1 text-xs font-semibold text-emerald-300">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          DAILY PROFIT HIT ✓
        </span>
      );
    }
    if (status === 'PAUSED' || status === 'STANDBY') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-400">
          <span className="h-2 w-2 rounded-full bg-amber-400" />
          {status}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-400">
        <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
        ACTIVE
      </span>
    );
  };

  return (
    <div className="flex min-h-screen bg-[#090C10] text-[#E6EDF3]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-60 lg:flex-col lg:fixed lg:inset-y-0 border-r border-[#232C3B] bg-[#0D1117]">
        <div className="flex h-16 items-center gap-2.5 border-b border-[#232C3B] px-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
            <Activity className="h-4 w-4" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-tight text-white">AI Trading</div>
            <div className="text-[10px] font-medium uppercase tracking-widest text-slate-400">
              Intelligence Terminal
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? 'bg-[#171E29] text-white border border-[#2A3649]'
                    : 'text-slate-400 hover:bg-[#131922] hover:text-slate-200 border border-transparent'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-emerald-400' : 'text-slate-500'}`} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[#232C3B] p-4 space-y-3">
          <div className="rounded-lg border border-[#232C3B] bg-[#11161E] p-3 text-xs space-y-1.5">
            <div className="flex items-center justify-between text-slate-400">
              <span>Daily Profit Goal</span>
              <span className="font-mono font-semibold text-emerald-400">
                {summary?.daily_profit?.enabled
                  ? summary.daily_profit.mode === 'dollar'
                    ? `+$${Number(summary.daily_profit.target_dollars).toLocaleString()}`
                    : `+${summary.daily_profit.target_percent}%`
                  : 'OFF'}
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-400">
              <span>Max Daily Loss</span>
              <span className="font-mono font-semibold text-amber-400">
                {summary?.account.max_daily_loss_pct ?? 10}%
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-400">
              <span>Trade Spend</span>
              <span className="font-mono font-semibold text-sky-400">
                {summary?.account.trade_spend_percent ?? 40}%
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between px-1">
            <div className="min-w-0">
              <div className="truncate text-xs font-medium text-slate-200">{user.name}</div>
              <div className="truncate text-[11px] text-slate-500">{user.email}</div>
            </div>
            <button
              onClick={onLogout}
              title="Sign Out"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-[#171E29] hover:text-red-400"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/70" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 flex w-64 flex-col bg-[#0D1117] border-r border-[#232C3B]">
            <div className="flex h-16 items-center justify-between border-b border-[#232C3B] px-4">
              <span className="font-bold text-white">AI Trading Intelligence</span>
              <button onClick={() => setMobileOpen(false)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-3">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      onTabChange(item.id);
                      setMobileOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                      active ? 'bg-[#171E29] text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${active ? 'text-emerald-400' : 'text-slate-500'}`} />
                    {item.label}
                  </button>
                );
              })}
            </nav>
            <div className="border-t border-[#232C3B] p-4">
              <button
                onClick={onLogout}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#232C3B] py-2 text-xs text-slate-300 hover:text-red-400"
              >
                <LogOut className="h-3.5 w-3.5" /> Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col lg:pl-60 min-w-0">
        {/* Top Status Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#232C3B] bg-[#0D1117]/95 px-4 backdrop-blur lg:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-[#171E29] hover:text-white lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-base font-semibold capitalize text-white">
              {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
            </h1>
            <div className="hidden sm:block">{statusBadge()}</div>
          </div>

          <div className="flex items-center gap-2">
            {/* In-App AI Trade Co-Pilot Button (accessible from any page) */}
            <button
              type="button"
              onClick={() => setCopilotOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/45 bg-emerald-500/15 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25"
              title="Ask AI Trade Co-Pilot about skipped trades, win rates, slippage, macro calendar & live risk"
            >
              <Bot className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">AI Co-Pilot</span>
            </button>

            {/* Instant Active Broker Switcher (works from any page) */}
            <div className="hidden sm:flex items-center gap-1.5 rounded-lg border border-sky-500/35 bg-[#11161E] px-2 py-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-sky-400">Broker</span>
              <select
                aria-label="Active Broker"
                value={activeBrokerId}
                disabled={switchingBroker}
                onChange={(e) => handleQuickBrokerChange(e.target.value)}
                className="bg-transparent text-xs font-semibold text-white outline-none cursor-pointer pr-1"
              >
                {brokerProviders.map((bp) => (
                  <option key={bp.id} value={bp.id} className="bg-[#0D1117] text-white">
                    {bp.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Always-On Auto-Execute & 1-Hour Post-Trade Cooldown Badges */}
            <span
              className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-emerald-300"
              title="Automatic execution is permanently ON — executes qualified setups automatically, then waits for cooldown"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              AUTO-EXEC: ON
            </span>
            {summary?.cooldown?.active ? (
              <span
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-amber-300"
                title="Mandatory post-trade cooldown active before the next trade can execute"
              >
                COOLDOWN: {summary.cooldown.remaining_minutes}m LEFT
              </span>
            ) : (
              <span
                className="hidden lg:inline-flex items-center gap-1.5 rounded-lg border border-[#232C3B] bg-[#11161E] px-2.5 py-1.5 font-mono text-[11px] text-slate-400"
                title="1-hour cooldown triggers automatically after any executed trade"
              >
                {summary?.cooldown?.minutes ?? 60}m COOLDOWN: READY
              </span>
            )}

            {/* Prominent PAPER / LIVE Mode Indicator */}
            <button
              onClick={() => onTabChange('settings')}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs font-bold tracking-wider transition ${
                mode === 'LIVE'
                  ? 'border-red-500/60 bg-red-500/15 text-red-400 hover:bg-red-500/25'
                  : 'border-amber-500/50 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
              }`}
              title="Trading Environment Mode"
            >
              <span className={`h-2 w-2 rounded-full ${mode === 'LIVE' ? 'bg-red-500 animate-pulse' : 'bg-amber-400'}`} />
              {mode} MODE
            </button>

            {/* Alerts Bell */}
            <div className="relative">
              <button
                onClick={openAlertsDrawer}
                className="relative rounded-lg border border-[#232C3B] bg-[#11161E] p-2 text-slate-300 hover:border-slate-500 hover:text-white"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {alertsOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-[#232C3B] bg-[#11161E] shadow-2xl z-40">
                  <div className="flex items-center justify-between border-b border-[#232C3B] px-4 py-3">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                      System Alerts
                    </span>
                    <button
                      onClick={markAllRead}
                      className="text-xs text-emerald-400 hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-[#1D2532]">
                    {alertsList.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-500">No alerts recorded yet.</div>
                    ) : (
                      alertsList.map((a) => (
                        <div key={a.id} className={`p-3.5 text-xs ${a.is_read ? 'opacity-70' : 'bg-[#151C26]'}`}>
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`font-semibold ${
                                a.severity === 'danger'
                                  ? 'text-red-400'
                                  : a.severity === 'warning'
                                  ? 'text-amber-400'
                                  : a.severity === 'success'
                                  ? 'text-emerald-400'
                                  : 'text-sky-400'
                              }`}
                            >
                              {a.title}
                            </span>
                            <span className="text-[10px] text-slate-500 shrink-0">{formatTime(a.created_at)}</span>
                          </div>
                          <p className="mt-1 leading-relaxed text-slate-300">{a.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Emergency Stop Banner if Active */}
        {summary?.emergency_stop && (
          <div className="flex items-center justify-between gap-3 border-b border-red-500/40 bg-red-950/60 px-6 py-2.5 text-xs text-red-200">
            <div className="flex items-center gap-2 font-medium">
              <ShieldAlert className="h-4 w-4 text-red-400 shrink-0" />
              EMERGENCY STOP IS ACTIVE — All automated entries are halted. Resume explicitly from the Dashboard when safe.
            </div>
            <button
              onClick={() => onTabChange('dashboard')}
              className="rounded border border-red-400/50 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-500/20"
            >
              Manage
            </button>
          </div>
        )}

        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto">{children}</main>

        <footer className="border-t border-[#1A222D] px-6 py-3 text-[11px] text-slate-500 flex flex-wrap items-center justify-between gap-2">
          <span>
            AI Trading Intelligence — Risk-first automated market analysis. No profits or accuracy are ever guaranteed.
          </span>
          <span>All-Timeframe Best-Trade Scanner (1m–1D) | Bidirectional BUY & SELL | Default: Paper Trading</span>
        </footer>
      </div>

      <AiCopilotDrawer open={copilotOpen} onClose={() => setCopilotOpen(false)} />
    </div>
  );
};
