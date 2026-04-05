import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { requestsApi, type ServiceRequest } from "../api/client";
import { PriorityBadge, StatusBadge } from "./Badge";
import { ChevronDown, AlertTriangle } from "lucide-react";

const STATUSES = ["", "NEW", "ASSIGNED", "IN_PROGRESS", "COMPLETED"];
const PRIORITIES = ["", "LOW", "MEDIUM", "HIGH", "CRITICAL"];

export function RequestList() {
  const qc = useQueryClient();
  const [filters, setFilters] = useState({ status: "", priority: "", category: "" });
  const [expanded, setExpanded] = useState<string | null>(null);

  const { data = [], isLoading } = useQuery({
    queryKey: ["requests", filters],
    queryFn: () => requestsApi.list({
      status: filters.status || undefined,
      priority: filters.priority || undefined,
      category: filters.category || undefined,
    }),
    refetchInterval: 15000,
  });

  const statusMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      requestsApi.updateStatus(id, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["requests"] }),
  });

  const setFilter = (k: string, v: string) => setFilters((f) => ({ ...f, [k]: v }));

  if (isLoading) return <div className="text-gray-400 p-6 animate-pulse">Loading requests...</div>;

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <select className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm" value={filters.status} onChange={(e) => setFilter("status", e.target.value)}>
          {STATUSES.map((s) => <option key={s} value={s}>{s || "All Statuses"}</option>)}
        </select>
        <select className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm" value={filters.priority} onChange={(e) => setFilter("priority", e.target.value)}>
          {PRIORITIES.map((p) => <option key={p} value={p}>{p || "All Priorities"}</option>)}
        </select>
        <input
          className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm"
          placeholder="Filter by category..."
          value={filters.category}
          onChange={(e) => setFilter("category", e.target.value)}
        />
      </div>

      {/* List */}
      {data.length === 0 && (
        <p className="text-center text-gray-400 py-12">No requests found.</p>
      )}

      {data.map((req: ServiceRequest) => (
        <div key={req.id} className={`bg-white rounded-xl border shadow-sm ${req.sla_breached ? "border-red-300" : "border-gray-100"}`}>
          <div
            className="flex items-center gap-3 p-4 cursor-pointer"
            onClick={() => setExpanded(expanded === req.id ? null : req.id)}
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-medium text-gray-800 truncate">{req.title}</p>
                {req.sla_breached && <AlertTriangle size={14} className="text-red-500 shrink-0" />}
              </div>
              <p className="text-xs text-gray-400 mt-0.5">{req.category ?? "Uncategorized"} · {new Date(req.created_at).toLocaleString()}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <PriorityBadge priority={req.priority} />
              <StatusBadge status={req.status} />
              <ChevronDown size={16} className={`text-gray-400 transition-transform ${expanded === req.id ? "rotate-180" : ""}`} />
            </div>
          </div>

          {expanded === req.id && (
            <div className="px-4 pb-4 border-t border-gray-50 pt-3 space-y-3">
              <p className="text-sm text-gray-600">{req.description}</p>
              {req.ai_summary && (
                <div className="bg-purple-50 border border-purple-100 rounded-lg p-3 text-sm">
                  <p className="font-semibold text-purple-700 mb-1">AI Summary</p>
                  <p className="text-gray-700">{req.ai_summary}</p>
                </div>
              )}
              {req.ai_resolution_steps && (
                <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 text-sm">
                  <p className="font-semibold text-blue-700 mb-1">Resolution Steps</p>
                  <pre className="whitespace-pre-wrap text-gray-700 font-sans">{req.ai_resolution_steps}</pre>
                </div>
              )}
              {req.assigned_to && <p className="text-xs text-gray-500">Assigned to: <span className="font-medium">{req.assigned_to}</span></p>}
              {req.sla_deadline && (
                <p className="text-xs text-gray-500">
                  SLA deadline: {new Date(req.sla_deadline).toLocaleString()}
                  {req.sla_breached && <span className="text-red-600 font-semibold ml-1">BREACHED</span>}
                </p>
              )}
              {/* Status update */}
              <div className="flex gap-2 flex-wrap pt-1">
                {["NEW", "ASSIGNED", "IN_PROGRESS", "COMPLETED"].map((s) => (
                  <button
                    key={s}
                    disabled={req.status === s || statusMut.isPending}
                    onClick={() => statusMut.mutate({ id: req.id, status: s })}
                    className="text-xs px-3 py-1 rounded-full border border-gray-200 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {s.replace("_", " ")}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
