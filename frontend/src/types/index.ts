export type NavTab =
  | 'dashboard'
  | 'markets'
  | 'analysis'
  | 'positions'
  | 'trades'
  | 'performance'
  | 'backtest'
  | 'settings';

export interface User {
  id: number;
  email: string;
  name: string;
  webhook_token: string;
  created_at: string;
}

export interface BrokerEnvStatus {
  connected: boolean;
  status: string;
  key_masked: string;
  account_id_masked: string;
  last_error: string;
  last_verified_at: string | null;
  secret_stored: boolean;
}

export interface BrokerSummary {
  paper: BrokerEnvStatus;
  live: BrokerEnvStatus;
}

export interface TimeframeRanking {
  timeframe: string;
  enabled?: boolean;
  trend: string;
  buy_score: number;
  sell_score: number;
  trade_score: number;
  direction: 'LONG' | 'SHORT' | 'NO_TRADE';
  best_side: 'LONG' | 'SHORT';
  entry_quality: string;
  strategy: string;
  risk_reward: number;
  has_setup: boolean;
  is_best: boolean;
  adx: number;
  rsi: number;
}

export interface DailyProfitState {
  enabled: boolean;
  mode: 'percent' | 'dollar';
  target_percent: number;
  target_dollars: number;
  effective_target_dollars: number;
  effective_target_pct: number;
  daily_pnl: number;
  daily_pnl_pct: number;
  realized_pnl: number;
  unrealized_pnl: number;
  progress_pct: number;
  remaining_dollars: number;
  reached: boolean;
  action: 'pause_new_trades' | 'notify_only';
  locked: boolean;
}

export interface AssetCard {
  selected: boolean;
  symbol: string;
  price: number | null;
  bid?: number | null;
  ask?: number | null;
  change_24h_pct: number;
  market_status: string;
  source?: string;
  data_valid?: boolean;
  trend: string;
  market_regime: string;
  market_regime_code?: string;
  confidence: number;
  confidence_tier: string;
  decision: 'LONG' | 'SHORT' | 'NO_TRADE';
  buy_score?: number;
  sell_score?: number;
  directional_edge?: 'BUY' | 'SELL' | 'NEUTRAL';
  entry_quality?: string;
  best_timeframe?: string;
  timeframe_rankings?: TimeframeRanking[];
  position: 'LONG' | 'SHORT' | 'NONE';
  position_detail: OpenPosition | null;
  news_risk: number;
  reason: string;
  analyzed_at?: string | null;
}

export interface OpenPosition {
  id: number;
  mode: string;
  broker_source: string;
  asset: string;
  direction: 'LONG' | 'SHORT';
  timeframe?: string;
  broker_bracket_attached?: number;
  quantity: number;
  remaining_quantity: number;
  entry_price: number;
  current_price: number;
  stop_loss: number;
  initial_stop_loss: number;
  take_profit_1: number;
  take_profit_2: number;
  take_profit_3: number | null;
  tp1_hit: number;
  tp2_hit: number;
  break_even_moved: number;
  trailing_active: number;
  notional_value: number;
  spend_percent: number;
  risk_percent: number;
  realized_partial_pnl: number;
  unrealized_pnl: number;
  confidence: number;
  strategy: string;
  market_regime: string;
  reason: string;
  news_conditions: string;
  status: string;
  broker_order_id: string;
  client_order_id: string;
  opened_at: string;
  updated_at: string;
  explanation?: Record<string, any>;
  stop_modifications?: StopModification[];
}

export interface StopModification {
  id?: number;
  old_stop: number;
  new_stop: number;
  action_type: string;
  reason: string;
  created_at: string;
}

export interface OrderRecord {
  id: number;
  mode: string;
  broker_source: string;
  client_order_id: string;
  broker_order_id: string;
  asset: string;
  side: string;
  order_type: string;
  quantity: number;
  notional_value: number;
  filled_price: number | null;
  status: string;
  error_message: string;
  created_at: string;
}

export interface TradeRecord {
  id: number;
  mode: 'BACKTEST' | 'PAPER_TRADING' | 'LIVE_TRADING';
  timestamp: string;
  closed_at: string;
  asset: string;
  direction: 'LONG' | 'SHORT';
  timeframe?: string;
  broker_source?: string;
  entry: number;
  exit: number;
  stop_loss: number;
  take_profit: number;
  position_size: number;
  notional_value: number;
  spend_percent: number;
  risk_percent: number;
  confidence: number;
  pnl: number;
  r_multiple: number;
  fees?: number;
  strategy: string;
  strategy_reason: string;
  market_regime: string;
  news_conditions: string;
  result: 'WIN' | 'LOSS' | 'BREAKEVEN';
  explanation?: Record<string, any>;
  stop_modifications?: StopModification[];
}

export interface AlertItem {
  id: number;
  event_type: string;
  severity: 'info' | 'warning' | 'danger' | 'success';
  title: string;
  message: string;
  asset: string;
  is_read: boolean;
  created_at: string;
}

export interface DashboardSummary {
  ok: boolean;
  system_status: string;
  mode: 'PAPER' | 'LIVE';
  mode_label: string;
  automatic_execution: boolean;
  trading_paused: boolean;
  emergency_stop: boolean;
  cooldown?: {
    active: boolean;
    minutes: number;
    remaining_minutes: number;
    remaining_seconds: number;
    last_trade_at: string | null;
    ends_at: string | null;
  };
  broker: BrokerSummary;
  active_broker?: string;
  active_broker_name?: string;
  broker_providers?: { id: string; name: string; supports_short_crypto: boolean }[];
  daily_profit?: DailyProfitState;
  scheduler: {
    running: boolean;
    autonomous_mode?: boolean;
    market_analysis_active: boolean;
    news_analysis_active: boolean;
    scan_interval_seconds?: number;
    position_check_seconds?: number;
    news_sources_active?: number;
    news_sources_list?: string[];
    last_monitor_tick: string | null;
    last_hourly_cycle: string | null;
    next_hourly_cycle: string | null;
    last_maintenance_at?: string | null;
    cycles_completed: number;
    auto_restarts?: number;
    last_error: string;
  };
  account: {
    source: string;
    connected: boolean;
    equity: number;
    cash: number;
    buying_power: number;
    daily_pnl: number;
    daily_pnl_pct: number;
    weekly_pnl: number;
    weekly_pnl_pct: number;
    unrealized_pnl: number;
    risk_used_pct: number;
    exposure_pct: number;
    daily_loss_used_pct: number;
    max_daily_loss_pct: number;
    drawdown_pct: number;
    max_drawdown_pct: number;
    trades_today: number;
    max_trades_per_day: number;
    trade_spend_percent: number;
    position_sizing_mode: string;
  };
  assets: {
    btc: AssetCard;
    gold: AssetCard;
  };
  watchlist_cards?: AssetCard[];
  session_info?: {
    session: string;
    label: string;
    liquidity: string;
    ny_time: string;
    filter_enabled: boolean;
    allowed: boolean;
    reason: string;
  };
  economic_calendar?: {
    enabled: boolean;
    blackout_active: boolean;
    allowed: boolean;
    active_event: any;
    next_high_event: any;
    upcoming_events: any[];
    pre_minutes: number;
    post_minutes: number;
    reason: string;
  };
  btc_microstructure?: any;
  unified_portfolio?: {
    environment: string;
    smart_routing_enabled: boolean;
    smart_routing_rules: Record<string, string>;
    connected_brokers_count: number;
    total_equity: number;
    total_cash: number;
    total_buying_power: number;
    total_open_positions: number;
    accounts: any[];
  };
  cross_asset_macro?: any;
  adaptive_calibration?: any;
  enabled_timeframes?: string[];
  native_broker_brackets_enabled?: boolean;
  correlation_guard_enabled?: boolean;
  phone_alerts_active?: number;
  two_fa_enabled?: boolean;
  db_engine?: {
    engine: string;
    persistent_cloud: boolean;
    label: string;
  };
  news_overview: {
    news_risk_score: number;
    in_blackout: boolean;
    blackout_reason: string;
    macro_bias: string;
    next_major_event: any;
    summary: string;
    sources_active?: number;
    sources_list?: string[];
    total_headlines_scanned?: number;
    top_headlines?: Array<{
      title: string;
      source: string;
      sentiment: string;
      impact: string;
      published: string;
    }>;
  };
  open_positions: OpenPosition[];
  open_orders: OrderRecord[];
  recent_trades: TradeRecord[];
  unread_alerts_count: number;
  recent_alerts: AlertItem[];
}

export interface GoldInstrument {
  symbol: string;
  name: string;
  exchange: string;
  tradingview_symbol: string;
  type: string;
  description: string;
}

export interface CandleBar {
  timestamp: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}
