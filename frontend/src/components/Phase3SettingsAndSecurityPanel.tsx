import React, { useEffect, useState } from 'react';
import { Cpu, KeyRound, Laptop, LogOut, ShieldCheck, Sliders, Zap } from 'lucide-react';
import { api, formatTime } from '../api/client';

interface Phase3SettingsAndSecurityPanelProps {
  settings: any;
  onUpdate: (updates: Record<string, any>) => Promise<void>;
}

export const Phase3SettingsAndSecurityPanel: React.FC<Phase3SettingsAndSecurityPanelProps> = ({
  settings,
  onUpdate,
}) => {
  // Phase 3 Intelligence & Execution Settings
  const [adaptive, setAdaptive] = useState(Boolean(settings?.adaptive_learning_enabled ?? true));
  const [htfLock, setHtfLock] = useState(Boolean(settings?.htf_alignment_lock_enabled ?? true));
  const [sweep, setSweep] = useState(Boolean(settings?.liquidity_sweep_enabled ?? true));
  const [crossMacro, setCrossMacro] = useState(Boolean(settings?.cross_asset_macro_enabled ?? true));
  const [vwapVp, setVwapVp] = useState(Boolean(settings?.vwap_volume_profile_enabled ?? true));
  const [metaEnabled, setMetaEnabled] = useState(Boolean(settings?.meta_labeling_enabled ?? true));
  const [metaMinProb, setMetaMinProb] = useState(Number(settings?.meta_min_probability ?? 52));
  const [playbook, setPlaybook] = useState(Boolean(settings?.regime_playbook_enabled ?? true));
  const [kelly, setKelly] = useState(Boolean(settings?.dynamic_kelly_sizing_enabled ?? true));
  const [eqProtect, setEqProtect] = useState(Boolean(settings?.equity_curve_protection_enabled ?? true));
  const [lossTrigger, setLossTrigger] = useState(Number(settings?.equity_curve_loss_streak_trigger ?? 2));
  const [execOrderType, setExecOrderType] = useState(String(settings?.execution_order_type ?? 'smart_maker_limit'));
  const [makerOffsetBps, setMakerOffsetBps] = useState(Number(settings?.maker_limit_offset_bps ?? 2.0));
  const [savingP3, setSavingP3] = useState(false);
  const [p3Msg, setP3Msg] = useState('');

  // Account Security Center (Change Password + Active Sessions)
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [revokeOthersOnChange, setRevokeOthersOnChange] = useState(true);
  const [pwMsg, setPwMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [pwLoading, setPwLoading] = useState(false);
  const [sessions, setSessions] = useState<any[]>([]);
  const [sessMsg, setSessMsg] = useState('');

  const loadSessions = async () => {
    try {
      const res = await api.listSessions();
      setSessions(res.sessions || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadSessions();
  }, []);

  const savePhase3 = async () => {
    setSavingP3(true);
    setP3Msg('');
    try {
      await onUpdate({
        adaptive_learning_enabled: adaptive,
        htf_alignment_lock_enabled: htfLock,
        liquidity_sweep_enabled: sweep,
        cross_asset_macro_enabled: crossMacro,
        vwap_volume_profile_enabled: vwapVp,
        meta_labeling_enabled: metaEnabled,
        meta_min_probability: metaMinProb,
        regime_playbook_enabled: playbook,
        dynamic_kelly_sizing_enabled: kelly,
        equity_curve_protection_enabled: eqProtect,
        equity_curve_loss_streak_trigger: lossTrigger,
        execution_order_type: execOrderType,
        maker_limit_offset_bps: makerOffsetBps,
      });
      setP3Msg('Phase 3 Intelligence, Dynamic Kelly & Smart Maker Execution settings saved.');
    } catch (err: any) {
      setP3Msg(err?.message || 'Failed to save settings.');
    } finally {
      setSavingP3(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    if (newPw.length < 8) {
      setPwMsg({ type: 'err', text: 'New password must be at least 8 characters long.' });
      return;
    }
    if (newPw !== confirmPw) {
      setPwMsg({ type: 'err', text: 'New password and confirmation do not match.' });
      return;
    }
    setPwLoading(true);
    try {
      const res = await api.changePassword(curPw, newPw, revokeOthersOnChange);
      setCurPw('');
      setNewPw('');
      setConfirmPw('');
      setPwMsg({
        type: 'ok',
        text: `Password updated successfully.${res.revoked_other_sessions ? ` Signed out ${res.revoked_other_sessions} other session(s).` : ''}`,
      });
      loadSessions();
    } catch (err: any) {
      setPwMsg({ type: 'err', text: err?.message || 'Could not update password.' });
    } finally {
      setPwLoading(false);
    }
  };

  const handleRevokeSession = async (id: number) => {
    try {
      await api.revokeSession(id);
      setSessMsg(`Session #${id} revoked.`);
      loadSessions();
    } catch (err: any) {
      setSessMsg(err?.message || 'Could not revoke session.');
    }
  };

  const handleRevokeOthers = async () => {
    try {
      const res = await api.revokeOtherSessions();
      setSessMsg(`Signed out ${res.revoked_count || 0} other active session(s).`);
      loadSessions();
    } catch (err: any) {
      setSessMsg(err?.message || 'Could not revoke other sessions.');
    }
  };

  return (
    <div className="space-y-5 pt-2">
      {/* Phase 3 Accuracy, Intelligence, Adaptive Sizing & Maker Execution */}
      <div className="rounded-xl border border-indigo-500/30 bg-[#11161E] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-bold text-white">
              <Cpu className="h-4 w-4 text-indigo-400" />
              Phase 3: AI Accuracy, Adaptive Intelligence &amp; Smart Maker Execution
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Control self-learning Bayesian calibration, Walk-Forward ML Meta-Labeling, HTF bias lock, liquidity sweeps, Cross-Asset Macro (DXY/US10Y/QQQ/SPY), VWAP/POC, Dynamic Kelly sizing &amp; Post-Only Maker limit execution.
            </p>
          </div>
          <button
            type="button"
            onClick={savePhase3}
            disabled={savingP3}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
          >
            {savingP3 ? 'Saving...' : 'Save Phase 3 Controls'}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3 text-xs">
          {[
            { label: 'Self-Learning Bayesian Calibration', desc: 'Auto-weights setups by closed-trade expectancy & prunes losing buckets', val: adaptive, set: setAdaptive },
            { label: 'Strict HTF Alignment Lock', desc: 'Blocks lower-TF trades fighting strong 1H/4H/1D trend', val: htfLock, set: setHtfLock },
            { label: 'Liquidity Sweep (Stop-Hunt) Detector', desc: 'Detects swing wick stop-hunts + immediate reclaims', val: sweep, set: setSweep },
            { label: 'Cross-Asset Macro Filter (DXY/US10Y/QQQ)', desc: 'Scores live Dollar, 10Y yield & Nasdaq tailwind/headwind', val: crossMacro, set: setCrossMacro },
            { label: 'Session VWAP (±2σ) & Volume Profile POC', desc: 'Rewards fair-value entries & penalizes >2σ chasing', val: vwapVp, set: setVwapVp },
            { label: 'Volatility-Adaptive Regime Playbooks', desc: 'Auto-switches Trend / Mean-Reversion / Panic (0.5x) playbooks', val: playbook, set: setPlaybook },
            { label: 'Walk-Forward ML Meta-Labeling Filter', desc: 'Pure out-of-sample P(TP before SL) probability gate', val: metaEnabled, set: setMetaEnabled },
            { label: 'Dynamic 0.25x Kelly + Volatility Sizing', desc: 'Scales size by Bayesian Kelly edge & ATR volatility', val: kelly, set: setKelly },
            { label: 'Equity-Curve Protection Throttle', desc: 'Cuts risk 50% on losing streaks or dips below 10-trade SMA', val: eqProtect, set: setEqProtect },
          ].map((item) => (
            <label
              key={item.label}
              className="flex items-start gap-2.5 rounded-lg border border-[#232C3B] bg-[#0D1117] p-3 cursor-pointer hover:border-indigo-500/40"
            >
              <input
                type="checkbox"
                checked={item.val}
                onChange={(e) => item.set(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-indigo-500"
              />
              <div>
                <div className="font-semibold text-slate-200">{item.label}</div>
                <div className="text-[11px] text-slate-400">{item.desc}</div>
              </div>
            </label>
          ))}
        </div>

        {/* Numeric & Smart Maker Execution Controls */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4 text-xs pt-1">
          <div className="rounded-lg border border-[#232C3B] bg-[#0D1117] p-3">
            <label className="block text-[11px] text-slate-400 mb-1">
              <Sliders className="inline h-3 w-3 mr-1" />
              ML Meta-Model Min Prob (%)
            </label>
            <input
              type="number"
              min={40}
              max={75}
              step={1}
              value={metaMinProb}
              onChange={(e) => setMetaMinProb(Number(e.target.value))}
              className="w-full rounded border border-[#232C3B] bg-[#11161E] px-2.5 py-1.5 font-mono text-white"
            />
          </div>
          <div className="rounded-lg border border-[#232C3B] bg-[#0D1117] p-3">
            <label className="block text-[11px] text-slate-400 mb-1">Equity Throttle Streak Trigger</label>
            <input
              type="number"
              min={2}
              max={6}
              value={lossTrigger}
              onChange={(e) => setLossTrigger(Number(e.target.value))}
              className="w-full rounded border border-[#232C3B] bg-[#11161E] px-2.5 py-1.5 font-mono text-white"
            />
          </div>
          <div className="rounded-lg border border-[#232C3B] bg-[#0D1117] p-3">
            <label className="block text-[11px] text-slate-400 mb-1">
              <Zap className="inline h-3 w-3 mr-1 text-emerald-400" />
              Order Execution Style
            </label>
            <select
              value={execOrderType}
              onChange={(e) => setExecOrderType(e.target.value)}
              className="w-full rounded border border-[#232C3B] bg-[#11161E] px-2.5 py-1.5 text-white"
            >
              <option value="smart_maker_limit">Smart Maker Limit (Post-Only, -70% fees)</option>
              <option value="market">Immediate Market Order</option>
            </select>
          </div>
          <div className="rounded-lg border border-[#232C3B] bg-[#0D1117] p-3">
            <label className="block text-[11px] text-slate-400 mb-1">Maker Passive Offset (bps)</label>
            <input
              type="number"
              min={0}
              max={15}
              step={0.5}
              value={makerOffsetBps}
              onChange={(e) => setMakerOffsetBps(Number(e.target.value))}
              className="w-full rounded border border-[#232C3B] bg-[#11161E] px-2.5 py-1.5 font-mono text-white"
            />
          </div>
        </div>

        {p3Msg && (
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
            {p3Msg}
          </div>
        )}
      </div>

      {/* Account Security Center: Change Password + Active Session Manager */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-5 space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-bold text-white">
            <KeyRound className="h-4 w-4 text-emerald-400" />
            Change Account Password
          </h3>
          <form onSubmit={handleChangePassword} className="space-y-3 text-xs">
            <div>
              <label className="block text-slate-400 mb-1">Current Password</label>
              <input
                type="password"
                required
                value={curPw}
                onChange={(e) => setCurPw(e.target.value)}
                className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-3 py-2 text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-slate-400 mb-1">New Password (8+ chars)</label>
                <input
                  type="password"
                  required
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Confirm New Password</label>
                <input
                  type="password"
                  required
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-3 py-2 text-white"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={revokeOthersOnChange}
                onChange={(e) => setRevokeOthersOnChange(e.target.checked)}
                className="accent-emerald-500"
              />
              Sign out all other active devices when password changes
            </label>
            {pwMsg && (
              <div
                className={`rounded-lg px-3 py-2 text-xs ${
                  pwMsg.type === 'ok'
                    ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                    : 'border border-red-500/30 bg-red-500/10 text-red-300'
                }`}
              >
                {pwMsg.text}
              </div>
            )}
            <button
              type="submit"
              disabled={pwLoading}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              {pwLoading ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>

        <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-white">
              <Laptop className="h-4 w-4 text-sky-400" />
              Active Login Sessions ({sessions.length})
            </h3>
            <button
              type="button"
              onClick={handleRevokeOthers}
              className="flex items-center gap-1 rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-[11px] font-semibold text-red-300 hover:bg-red-500/20"
            >
              <LogOut className="h-3 w-3" /> Sign Out Others
            </button>
          </div>
          <div className="space-y-2 max-h-56 overflow-y-auto">
            {sessions.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-lg border border-[#232C3B] bg-[#0D1117] px-3 py-2 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-slate-200">Session #{s.id}</span>
                    {s.is_current && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                        <ShieldCheck className="h-3 w-3" /> This Device
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Signed in {formatTime(s.created_at)} · Expires {formatTime(s.expires_at)}
                  </div>
                </div>
                {!s.is_current && (
                  <button
                    type="button"
                    onClick={() => handleRevokeSession(s.id)}
                    className="rounded border border-red-500/30 px-2 py-1 text-[11px] text-red-300 hover:bg-red-500/15"
                  >
                    Revoke
                  </button>
                )}
              </div>
            ))}
          </div>
          {sessMsg && <div className="text-[11px] text-sky-300">{sessMsg}</div>}
        </div>
      </div>
    </div>
  );
};
