import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { aiApi, requestsApi, type AnalyzeResponse } from "../api/client";
import { Sparkles, Send, Loader2 } from "lucide-react";

const CATEGORIES = ["AUTO", "IT", "Maintenance", "Security", "Facilities", "Other"];
const PRIORITIES = ["AUTO", "LOW", "MEDIUM", "HIGH", "CRITICAL"];

export function RequestForm({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({ title: "", description: "", category: "AUTO", priority: "AUTO", location: "" });
  const [preview, setPreview] = useState<AnalyzeResponse | null>(null);

  const analyzeMut = useMutation({
    mutationFn: () => aiApi.analyze(form.description),
    onSuccess: (data) => setPreview(data),
  });

  const createMut = useMutation({
    mutationFn: () => requestsApi.create({ ...form, location: form.location || undefined }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["requests"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      onClose();
    },
  });

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-40 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 space-y-4">
        <h2 className="text-lg font-bold text-gray-800">New Service Request</h2>

        <input
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
          placeholder="Title *"
          value={form.title}
          onChange={(e) => set("title", e.target.value)}
        />
        <textarea
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none"
          placeholder="Description *"
          rows={3}
          value={form.description}
          onChange={(e) => set("description", e.target.value)}
        />

        <div className="grid grid-cols-2 gap-3">
          <select className="border border-gray-200 rounded-lg px-3 py-2 text-sm" value={form.category} onChange={(e) => set("category", e.target.value)}>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <select className="border border-gray-200 rounded-lg px-3 py-2 text-sm" value={form.priority} onChange={(e) => set("priority", e.target.value)}>
            {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
          </select>
        </div>

        <input
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
          placeholder="Location (optional)"
          value={form.location}
          onChange={(e) => set("location", e.target.value)}
        />

        {/* AI Preview */}
        {form.description.length > 10 && (
          <button
            onClick={() => analyzeMut.mutate()}
            disabled={analyzeMut.isPending}
            className="flex items-center gap-2 text-sm text-purple-600 hover:text-purple-800 font-medium"
          >
            {analyzeMut.isPending ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
            Preview AI analysis
          </button>
        )}

        {preview && (
          <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 text-sm space-y-1">
            <p><span className="font-semibold">Priority:</span> {preview.priority}</p>
            <p><span className="font-semibold">Category:</span> {preview.category}</p>
            <p><span className="font-semibold">Summary:</span> {preview.summary}</p>
            <p className="text-xs text-gray-500">Confidence: {(preview.confidence * 100).toFixed(0)}%</p>
          </div>
        )}

        <div className="flex gap-3 justify-end pt-2">
          <button onClick={onClose} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
          <button
            onClick={() => createMut.mutate()}
            disabled={!form.title || !form.description || createMut.isPending}
            className="flex items-center gap-2 px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {createMut.isPending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
            Submit Request
          </button>
        </div>
      </div>
    </div>
  );
}
