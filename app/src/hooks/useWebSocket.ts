import { useEffect, useRef } from 'react';
import { useIrrigationStore } from '../store/useIrrigationStore';

export function useWebSocket() {
  const { deviceIp, isConnected, updateStatus, refreshStatus } = useIrrigationStore();
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectRef = useRef<ReturnType<typeof setTimeout>>();

  const connect = () => {
    if (!deviceIp || !isConnected) return;
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const ws = new WebSocket(`ws://${deviceIp}/ws`);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log('[WS] Conectado');
    };

    ws.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        updateStatus(data);
      } catch {}
    };

    ws.onerror = (e) => {
      console.log('[WS] Error', e);
    };

    ws.onclose = () => {
      console.log('[WS] Desconectado. Reconectando en 3s...');
      reconnectRef.current = setTimeout(() => connect(), 3000);
    };
  };

  useEffect(() => {
    if (deviceIp && isConnected) {
      connect();
      // Fallback polling cada 5s en caso de que WS falle
      const poll = setInterval(() => {
        if (wsRef.current?.readyState !== WebSocket.OPEN) {
          refreshStatus();
        }
      }, 5000);

      return () => {
        clearInterval(poll);
        clearTimeout(reconnectRef.current);
        wsRef.current?.close();
      };
    }
  }, [deviceIp, isConnected]);

  return wsRef.current;
}
