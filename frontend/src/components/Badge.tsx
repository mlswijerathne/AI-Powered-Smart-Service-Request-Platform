
const PRIORITY_COLORS: Record<string, string> = {
  CRITICAL: "bg-red-100 text-red-800 border border-red-300",
  HIGH: "bg-orange-100 text-orange-800 border border-orange-300",
  MEDIUM: "bg-yellow-100 text-yellow-800 border border-yellow-300",
  LOW: "bg-green-100 text-green-800 border border-green-300",
};

const STATUS_COLORS: Record<string, string> = {
  NEW: "bg-blue-100 text-blue-800 border border-blue-300",
  ASSIGNED: "bg-purple-100 text-purple-800 border border-purple-300",
  IN_PROGRESS: "bg-yellow-100 text-yellow-800 border border-yellow-300",
  COMPLETED: "bg-green-100 text-green-800 border border-green-300",
};

export function PriorityBadge({ priority }: { priority: string }) {
  return (
    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${PRIORITY_COLORS[priority] ?? "bg-gray-100 text-gray-700"}`}>
      {priority}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${STATUS_COLORS[status] ?? "bg-gray-100 text-gray-700"}`}>
      {status.replace("_", " ")}
    </span>
  );
}
