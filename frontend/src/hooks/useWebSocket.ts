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

const MAX_RETRY_DELAY = 30_000;

export function useWebSocket(onMessage: (msg: WsMessage) => void) {
  const ws = useRef<WebSocket | null>(null);
  const onMessageRef = useRef(onMessage);
  const retryDelay = useRef(3_000);
  const stopped = useRef(false);
  onMessageRef.current = onMessage;

  const connect = useCallback(() => {
    if (stopped.current) return;
    const socket = new WebSocket(`${WS_URL}/ws/alerts`);
    socket.onopen = () => {
      retryDelay.current = 3_000; // reset backoff on successful connect
    };
    socket.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data) as WsMessage;
        onMessageRef.current(data);
      } catch {}
    };
    socket.onerror = () => {
      // suppress — onclose will handle reconnect
    };
    socket.onclose = () => {
      if (stopped.current) return;
      setTimeout(connect, retryDelay.current);
      retryDelay.current = Math.min(retryDelay.current * 2, MAX_RETRY_DELAY);
    };
    ws.current = socket;
  }, []);

  useEffect(() => {
    stopped.current = false;
    connect();
    return () => {
      stopped.current = true;
      ws.current?.close();
    };
  }, [connect]);
}
