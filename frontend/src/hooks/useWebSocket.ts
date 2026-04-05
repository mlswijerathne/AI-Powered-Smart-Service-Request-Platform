import { useEffect, useRef, useCallback } from "react";

const WS_URL = (import.meta.env.VITE_API_URL || "http://localhost:8000")
  .replace("http://", "ws://")
  .replace("https://", "wss://");

export interface WsMessage {
  type: string;
  request_id?: string;
  message?: string;
  priority?: string;
  category?: string;
  status?: string;
}

export function useWebSocket(onMessage: (msg: WsMessage) => void) {
  const ws = useRef<WebSocket | null>(null);
  const onMessageRef = useRef(onMessage);
  onMessageRef.current = onMessage;

  const connect = useCallback(() => {
    const socket = new WebSocket(`${WS_URL}/ws/alerts`);
    socket.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data) as WsMessage;
        onMessageRef.current(data);
      } catch {}
    };
    socket.onclose = () => {
      setTimeout(connect, 3000);
    };
    ws.current = socket;
  }, []);

  useEffect(() => {
    connect();
    return () => ws.current?.close();
  }, [connect]);
}
