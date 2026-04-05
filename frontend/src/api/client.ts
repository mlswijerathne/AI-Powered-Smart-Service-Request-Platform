import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

export const api = axios.create({ baseURL: BASE_URL });

export type Priority = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type Status = "NEW" | "ASSIGNED" | "IN_PROGRESS" | "COMPLETED";

export interface ServiceRequest {
  id: string;
  title: string;
  description: string;
  category: string | null;
  priority: Priority;
  location: string | null;
  status: Status;
  assigned_to: string | null;
  ai_summary: string | null;
  ai_resolution_steps: string | null;
  sla_deadline: string | null;
  sla_breached: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateRequestPayload {
  title: string;
  description: string;
  category?: string;
  priority?: string;
  location?: string;
}

export interface AnalyzeResponse {
  priority: string;
  category: string;
  summary: string;
  resolution_steps: string[];
  confidence: number;
}

export interface ChatResponse {
  title: string;
  description: string;
  category: string;
  priority: string;
  location: string | null;
  ai_processed: boolean;
}

export interface DashboardStats {
  total_requests: number;
  by_status: Record<string, number>;
  by_priority: Record<string, number>;
  sla_breached: number;
}

export const requestsApi = {
  list: (params?: { status?: string; category?: string; priority?: string }) =>
    api.get<ServiceRequest[]>("/requests", { params }).then((r) => r.data),
  get: (id: string) =>
    api.get<ServiceRequest>(`/requests/${id}`).then((r) => r.data),
  create: (payload: CreateRequestPayload) =>
    api.post<ServiceRequest>("/requests", payload).then((r) => r.data),
  updateStatus: (id: string, status: string) =>
    api.put<ServiceRequest>(`/requests/${id}/status`, { status }).then((r) => r.data),
  assign: (id: string, assigned_to: string) =>
    api.put<ServiceRequest>(`/requests/${id}/assign`, { assigned_to }).then((r) => r.data),
};

export const aiApi = {
  analyze: (description: string) =>
    api.post<AnalyzeResponse>("/ai/analyze", { description }).then((r) => r.data),
  chat: (message: string) =>
    api.post<ChatResponse>("/ai/chat", { message }).then((r) => r.data),
};

export const dashboardApi = {
  get: () => api.get<DashboardStats>("/dashboard").then((r) => r.data),
};
