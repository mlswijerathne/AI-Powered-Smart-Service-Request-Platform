import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { aiApi, requestsApi, type ChatResponse } from "../api/client";
import { MessageSquare, Send, Loader2, CheckCircle, AlertTriangle } from "lucide-react";

export function ChatAssistant() {
  const qc = useQueryClient();
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<ChatResponse | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const chatMut = useMutation({
    mutationFn: () => aiApi.chat(message),
    onSuccess: (data) => setResult(data),
  });

  const submitMut = useMutation({
    mutationFn: () =>
      requestsApi.create({
        title: result!.title,
        description: result!.description,
        category: result!.category,
        priority: result!.priority,
        location: result!.location ?? undefined,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["requests"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      setSubmitted(true);
      setTimeout(() => { setMessage(""); setResult(null); setSubmitted(false); }, 2000);
    },
  });

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 space-y-4">
      <div className="flex items-center gap-2">
        <MessageSquare size={18} className="text-purple-600" />
        <h3 className="font-semibold text-gray-800">AI Chat Assistant</h3>
      </div>
      <p className="text-xs text-gray-500">Describe your issue in plain language — AI will structure it into a request.</p>

      <div className="flex gap-2">
        <input
          className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
          placeholder='e.g. "WiFi is down in the library hall"'
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && message && chatMut.mutate()}
        />
        <button
          onClick={() => chatMut.mutate()}
          disabled={!message || chatMut.isPending}
          className="px-3 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50"
        >
          {chatMut.isPending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
        </button>
      </div>

      {chatMut.isError && (
        <div className="flex items-center gap-2 text-red-500 text-xs bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          <AlertTriangle size={14} />
          Could not reach the server. Check your connection and try again.
        </div>
      )}

      {result && !submitted && (
        <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 space-y-2 text-sm">
          {!result.ai_processed && (
            <div className="flex items-center gap-1 text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded px-2 py-1">
              <AlertTriangle size={12} />
              AI unavailable — request created from your message. You can edit fields before submitting.
            </div>
          )}
          <p><span className="font-semibold">Title:</span> {result.title}</p>
          <p><span className="font-semibold">Category:</span> {result.category}</p>
          <p><span className="font-semibold">Priority:</span> {result.priority}</p>
          {result.location && <p><span className="font-semibold">Location:</span> {result.location}</p>}
          <p className="text-gray-600">{result.description}</p>
          {submitMut.isError && (
            <p className="text-xs text-red-500">Failed to submit request. Please try again.</p>
          )}
          <button
            onClick={() => submitMut.mutate()}
            disabled={submitMut.isPending}
            className="mt-2 flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg text-sm hover:bg-purple-700"
          >
            {submitMut.isPending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
            Submit this request
          </button>
        </div>
      )}

      {submitted && (
        <div className="flex items-center gap-2 text-green-600 text-sm font-medium">
          <CheckCircle size={16} /> Request submitted!
        </div>
      )}
    </div>
  );
}
