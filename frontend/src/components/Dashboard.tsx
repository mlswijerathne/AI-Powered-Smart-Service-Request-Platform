import { useQuery } from "@tanstack/react-query";
import { dashboardApi } from "../api/client";
import { AlertTriangle, CheckCircle, Clock, List } from "lucide-react";

export function Dashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard"],
    queryFn: dashboardApi.get,
    refetchInterval: 10000,
  });

  if (isLoading) return <div className="animate-pulse text-gray-400 p-6">Loading dashboard...</div>;
  if (!data) return null;

  const stats = [
    { label: "Total Requests", value: data.total_requests, icon: <List size={20} />, color: "text-blue-600 bg-blue-50" },
    { label: "SLA Breached", value: data.sla_breached, icon: <AlertTriangle size={20} />, color: "text-red-600 bg-red-50" },
    { label: "Completed", value: data.by_status["COMPLETED"] ?? 0, icon: <CheckCircle size={20} />, color: "text-green-600 bg-green-50" },
    { label: "In Progress", value: data.by_status["IN_PROGRESS"] ?? 0, icon: <Clock size={20} />, color: "text-yellow-600 bg-yellow-50" },
  ];

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-gray-800">Dashboard</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map((s) => (
          <div key={s.label} className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 flex items-center gap-3">
            <div className={`p-2 rounded-lg ${s.color}`}>{s.icon}</div>
            <div>
              <p className="text-2xl font-bold text-gray-800">{s.value}</p>
              <p className="text-xs text-gray-500">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <h3 className="font-semibold text-gray-700 mb-3">By Status</h3>
          {Object.entries(data.by_status).map(([k, v]) => (
            <div key={k} className="flex justify-between text-sm py-1 border-b border-gray-50">
              <span className="text-gray-600">{k.replace("_", " ")}</span>
              <span className="font-medium">{v}</span>
            </div>
          ))}
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <h3 className="font-semibold text-gray-700 mb-3">By Priority</h3>
          {Object.entries(data.by_priority).map(([k, v]) => (
            <div key={k} className="flex justify-between text-sm py-1 border-b border-gray-50">
              <span className="text-gray-600">{k}</span>
              <span className="font-medium">{v}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
