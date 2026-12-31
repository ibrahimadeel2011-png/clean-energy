import React, { useCallback, useEffect, useState } from 'react';
import { api } from './api/client';
import { Layout } from './components/Layout';
import { AIAnalysisPage } from './pages/AIAnalysisPage';
import { BacktestPage } from './pages/BacktestPage';
import { DashboardPage } from './pages/DashboardPage';
import { LoginPage } from './pages/LoginPage';
import { MarketsPage } from './pages/MarketsPage';
import { PerformancePage } from './pages/PerformancePage';
import { PositionsPage } from './pages/PositionsPage';
import { SettingsPage } from './pages/SettingsPage';
import { TradesPage } from './pages/TradesPage';
import { DashboardSummary, NavTab, User } from './types';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [focusedAsset, setFocusedAsset] = useState<string | undefined>(undefined);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await api.dashboardSummary();
      setSummary(res);
    } catch (err: any) {
      if (err?.status === 401) {
        setUser(null);
      }
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const accessKey = params.get('access');
    if (accessKey) {
      // Immediately strip private key from address bar so it never leaks in browser history/screenshots
      window.history.replaceState({}, document.title, window.location.pathname);
      api
        .personalKeyLogin(accessKey)
        .then((res) => setUser(res.user))
        .catch(() => setUser(null))
        .finally(() => setAuthChecked(true));
      return;
    }

    api
      .me()
      .then((res) => {
        setUser(res.user);
      })
      .catch(() => {
        setUser(null);
      })
      .finally(() => setAuthChecked(true));
  }, []);

  useEffect(() => {
    if (!user) return;
    loadDashboard();
    const timer = window.setInterval(loadDashboard, 10000);
    return () => window.clearInterval(timer);
  }, [user, loadDashboard]);

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // ignore
    }
    setUser(null);
    setSummary(null);
    setActiveTab('dashboard');
    setFocusedAsset(undefined);
  };

  const handleNavigate = (tab: NavTab, asset?: string) => {
    setFocusedAsset(asset);
    setActiveTab(tab);
  };

  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090C10] text-sm text-slate-400">
        Initializing AI Trading Intelligence...
      </div>
    );
  }

  if (!user) {
    return <LoginPage onAuthenticated={(u) => setUser(u)} />;
  }

  return (
    <Layout
      user={user}
      activeTab={activeTab}
      onTabChange={(t) => {
        setActiveTab(t);
        if (t === 'dashboard') loadDashboard();
      }}
      summary={summary}
      onLogout={handleLogout}
      onRefreshDashboard={loadDashboard}
    >
      {activeTab === 'dashboard' && (
        <DashboardPage summary={summary} onRefresh={loadDashboard} onNavigate={handleNavigate} />
      )}
      {activeTab === 'markets' && (
        <MarketsPage
          summary={summary}
          initialSymbol={focusedAsset}
          onRefreshDashboard={loadDashboard}
        />
      )}
      {activeTab === 'analysis' && (
        <AIAnalysisPage
          summary={summary}
          initialSymbol={focusedAsset}
          onRefreshDashboard={loadDashboard}
        />
      )}
      {activeTab === 'positions' && <PositionsPage onRefreshDashboard={loadDashboard} />}
      {activeTab === 'trades' && <TradesPage />}
      {activeTab === 'performance' && <PerformancePage />}
      {activeTab === 'backtest' && <BacktestPage summary={summary} />}
      {activeTab === 'settings' && <SettingsPage onRefreshDashboard={loadDashboard} />}
    </Layout>
  );
}
