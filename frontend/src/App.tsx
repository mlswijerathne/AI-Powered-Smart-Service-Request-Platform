import React, { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Dashboard } from "./components/Dashboard";
import { RequestList } from "./components/RequestList";
import { RequestForm } from "./components/RequestForm";
import { ChatAssistant } from "./components/ChatAssistant";
import { AlertBanner } from "./components/AlertBanner";
import { Plus, LayoutDashboard, List, MessageSquare } from "lucide-react";

const qc = new QueryClient();

type Tab = "dashboard" | "requests" | "chat";

function App() {
  const [tab, setTab] = useState<Tab>("dashboard");
  const [showForm, setShowForm] = useState(false);

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard size={16} /> },
    { id: "requests", label: "Requests", icon: <List size={16} /> },
    { id: "chat", label: "AI Chat", icon: <MessageSquare size={16} /> },
  ];

  return (
    <QueryClientProvider client={qc}>
      <div className="min-h-screen bg-gray-50">
        <AlertBanner />

        {/* Header */}
        <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-gray-900">Smart Service Platform</h1>
            <p className="text-xs text-gray-400">AI-Powered Request Management</p>
          </div>
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
          >
            <Plus size={16} /> New Request
          </button>
        </header>

        {/* Nav */}
        <nav className="bg-white border-b border-gray-100 px-6">
          <div className="flex gap-1">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                  tab === t.id
                    ? "border-blue-600 text-blue-600"
                    : "border-transparent text-gray-500 hover:text-gray-700"
                }`}
              >
                {t.icon} {t.label}
              </button>
            ))}
          </div>
        </nav>

        {/* Content */}
        <main className="max-w-5xl mx-auto p-6">
          {tab === "dashboard" && <Dashboard />}
          {tab === "requests" && <RequestList />}
          {tab === "chat" && <ChatAssistant />}
        </main>

        {showForm && <RequestForm onClose={() => setShowForm(false)} />}
      </div>
    </QueryClientProvider>
  );
}

export default App;
