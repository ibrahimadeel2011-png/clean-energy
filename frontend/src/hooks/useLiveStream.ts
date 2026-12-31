import { useEffect, useRef, useState } from 'react';
import { getSessionToken } from '../api/client';

export interface LiveQuoteTick {
  price: number;
  bid?: number;
  ask?: number;
  change_24h_pct?: number;
  source?: string;
}

export interface LiveStreamState {
  connected: boolean;
  quotes: Record<string, LiveQuoteTick>;
  positionPnlById: Record<number, { price: number; unrealized_pnl: number }>;
  totalUnrealizedPnl: number | null;
  lastTickAt: string | null;
}

export function useLiveStream(): LiveStreamState {
  const [state, setState] = useState<LiveStreamState>({
    connected: false,
    quotes: {},
    positionPnlById: {},
    totalUnrealizedPnl: null,
    lastTickAt: null,
  });
  const wsRef = useRef<WebSocket | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    let closed = false;

    const connect = () => {
      if (closed) return;
      const tok = getSessionToken();
      if (!tok) return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${proto}//${window.location.host}/api/ws/live?token=${encodeURIComponent(tok)}`;
      try {
        const ws = new WebSocket(url);
        wsRef.current = ws;
        ws.onopen = () => {
          if (!closed) setState((prev) => ({ ...prev, connected: true }));
        };
        ws.onmessage = (ev) => {
          if (closed) return;
          try {
            const msg = JSON.parse(ev.data);
            if (msg?.type === 'tick') {
              const posMap: Record<number, { price: number; unrealized_pnl: number }> = {};
              for (const p of msg.positions || []) {
                posMap[p.id] = { price: p.price, unrealized_pnl: p.unrealized_pnl };
              }
              setState({
                connected: true,
                quotes: msg.quotes || {},
                positionPnlById: posMap,
                totalUnrealizedPnl: typeof msg.total_unrealized_pnl === 'number' ? msg.total_unrealized_pnl : null,
                lastTickAt: msg.timestamp || null,
              });
            }
          } catch {
            // ignore malformed tick
          }
        };
        ws.onclose = () => {
          if (!closed) {
            setState((prev) => ({ ...prev, connected: false }));
            timerRef.current = window.setTimeout(connect, 4000);
          }
        };
        ws.onerror = () => {
          try {
            ws.close();
          } catch {
            // ignore
          }
        };
      } catch {
        timerRef.current = window.setTimeout(connect, 5000);
      }
    };

    connect();
    return () => {
      closed = true;
      if (timerRef.current) window.clearTimeout(timerRef.current);
      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  return state;
}
