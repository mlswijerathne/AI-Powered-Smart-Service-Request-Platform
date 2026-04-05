import { useState } from "react";
import { type WsMessage, useWebSocket } from "../hooks/useWebSocket";
import { AlertTriangle, X } from "lucide-react";

interface Alert {
  id: number;
  type: string;
  message: string;
}

let _id = 0;

export function AlertBanner() {
  const [alerts, setAlerts] = useState<Alert[]>([]);

  useWebSocket((msg: WsMessage) => {
    if (msg.type === "CRITICAL_CREATED" || msg.type === "SLA_BREACHED") {
      const alert: Alert = { id: ++_id, type: msg.type, message: msg.message ?? "" };
      setAlerts((prev) => [alert, ...prev].slice(0, 5));
    }
  });

  const dismiss = (id: number) => setAlerts((prev) => prev.filter((a) => a.id !== id));

  if (!alerts.length) return null;

  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 w-80">
      {alerts.map((a) => (
        <div key={a.id} className="flex items-start gap-2 bg-red-600 text-white rounded-lg px-4 py-3 shadow-lg">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          <div className="flex-1 text-sm">
            <p className="font-semibold">{a.type.replace("_", " ")}</p>
            <p className="opacity-90">{a.message}</p>
          </div>
          <button onClick={() => dismiss(a.id)}><X size={16} /></button>
        </div>
      ))}
    </div>
  );
}
