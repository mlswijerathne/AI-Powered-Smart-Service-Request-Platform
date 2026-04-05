import { useEffect, useRef, useCallback } from 'react';
import Constants from 'expo-constants';

const BASE = (
  Constants.expoConfig?.extra?.apiUrl ?? 'http://192.168.1.100:8000'
)
  .replace('http://', 'ws://')
  .replace('https://', 'wss://');

export interface WsMessage {
  type: string;
  request_id?: string;
  message?: string;
  priority?: string;
  status?: string;
}

export function useWebSocket(onMessage: (msg: WsMessage) => void) {
  const ws = useRef<WebSocket | null>(null);
  const onRef = useRef(onMessage);
  onRef.current = onMessage;

  const connect = useCallback(() => {
    const socket = new WebSocket(`${BASE}/ws/alerts`);
    socket.onmessage = (e) => {
      try {
        onRef.current(JSON.parse(e.data) as WsMessage);
      } catch {}
    };
    socket.onclose = () => setTimeout(connect, 3000);
    ws.current = socket;
  }, []);

  useEffect(() => {
    connect();
    return () => ws.current?.close();
  }, [connect]);
}
