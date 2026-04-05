# AI-Powered Smart Service Request Platform
## Architecture Document v1.0
### NSBM Hackathon 2026

---

## 1. System Overview

An AI-enhanced service request platform that handles intelligent request intake, auto-classification, priority prediction, agentic resolution workflows, and real-time status tracking.

---

## 2. Technology Stack

| Layer | Technology | Reason |
|---|---|---|
| Backend API | Python FastAPI | Async support, easy AI/LLM integration, fast dev |
| Frontend UI | React + TypeScript + Tailwind CSS | Rich UI, real-time capable |
| Database | Neon DB (Serverless PostgreSQL) | Serverless, no infra to manage, free tier, cloud-native |
| Cache / Pub-Sub | Redis | Event queue, SLA scheduler |
| LLM / GenAI | OpenAI API (gpt-4o) | Priority prediction, agentic workflow, chat |
| Real-Time | WebSocket (FastAPI native) | Live request status updates |
| Deployment | Docker Compose → Render / Railway | Fast hackathon deployment |

---

## 3. High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                         │
│                                                             │
│   ┌─────────────────┐          ┌──────────────────────┐    │
│   │  React Web App  │          │  AI Chat Interface   │    │
│   │  (Dashboard +   │          │  (Conversational     │    │
│   │   Request UI)   │          │   Request Intake)    │    │
│   └────────┬────────┘          └──────────┬───────────┘    │
└────────────┼──────────────────────────────┼────────────────┘
             │  REST / WebSocket            │
┌────────────▼──────────────────────────────▼────────────────┐
│                       API GATEWAY LAYER                     │
│              FastAPI Application (Port 8000)                │
│                                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐  │
│  │  /requests   │  │  /ai/*       │  │  /dashboard      │  │
│  │  (CRUD)      │  │  (analyze,   │  │  (stats, SLA)    │  │
│  │              │  │   chat)      │  │                  │  │
│  └──────┬───────┘  └──────┬───────┘  └──────────────────┘  │
└─────────┼────────────────┼──────────────────────────────────┘
          │                │
┌─────────▼────────────────▼──────────────────────────────────┐
│                      SERVICE LAYER                          │
│                                                             │
│  ┌───────────────────┐    ┌───────────────────────────────┐ │
│  │  RequestService   │    │       AI Agent Service        │ │
│  │  - create         │    │  ┌─────────────────────────┐  │ │
│  │  - update status  │    │  │  Agentic Workflow        │  │ │
│  │  - assign         │    │  │  1. Analyze request      │  │ │
│  │  - filter/search  │    │  │  2. Predict priority     │  │ │
│  └────────┬──────────┘    │  │  3. Auto-classify cat.   │  │ │
│           │               │  │  4. Trigger alerts       │  │ │
│  ┌────────▼──────────┐    │  │  5. Suggest resolution   │  │ │
│  │  AlertService     │    │  └─────────────────────────┘  │ │
│  │  - CRITICAL alert │    │                               │ │
│  │  - SLA breach     │    │  ┌─────────────────────────┐  │ │
│  │  - WebSocket push │    │  │  Chat Assistant          │  │ │
│  └───────────────────┘    │  │  - NL → structured req  │  │ │
│                           │  └─────────────────────────┘  │ │
│  ┌───────────────────┐    └───────────────┬───────────────┘ │
│  │  SLAScheduler     │                    │                 │
│  │  (background job) │         ┌──────────▼──────────┐     │
│  │  - check breaches │         │  OpenAI API          │     │
│  │  - auto-escalate  │         │  (gpt-4o)            │     │
│  └───────────────────┘         └─────────────────────┘     │
└─────────────────────────────────────────────────────────────┘
          │
┌─────────▼───────────────────────────────────────────────────┐
│                       DATA LAYER                            │
│                                                             │
│   ┌──────────────────────┐     ┌──────────────────────────┐  │
│   │   Neon DB            │     │   Redis                  │  │
│   │   (Serverless PG)    │     │   - event pub/sub        │  │
│   │   - requests         │     │   - SLA timers           │  │
│   │   - audit_log        │     │   - session cache        │  │
│   │   - alerts           │     │                          │  │
│   └──────────────────────┘     └──────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

---

## 4. Database Schema

```sql
-- Core request table
CREATE TABLE requests (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title       VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    category    VARCHAR(100),           -- AUTO-filled by AI
    priority    VARCHAR(20),            -- LOW | MEDIUM | HIGH | CRITICAL | AUTO
    location    VARCHAR(255),
    status      VARCHAR(20) DEFAULT 'NEW',  -- NEW | ASSIGNED | IN_PROGRESS | COMPLETED
    assigned_to VARCHAR(100),
    ai_summary  TEXT,                   -- AI-generated short summary
    ai_resolution_steps TEXT,           -- AI-suggested steps
    sla_deadline TIMESTAMPTZ,
    sla_breached BOOLEAN DEFAULT FALSE,
    created_at  TIMESTAMPTZ DEFAULT NOW(),
    updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Audit trail
CREATE TABLE audit_log (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    request_id  UUID REFERENCES requests(id),
    action      VARCHAR(100),           -- STATUS_CHANGED | ASSIGNED | ESCALATED
    old_value   VARCHAR(100),
    new_value   VARCHAR(100),
    actor       VARCHAR(100),
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Alert events
CREATE TABLE alerts (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    request_id  UUID REFERENCES requests(id),
    alert_type  VARCHAR(50),            -- CRITICAL_CREATED | SLA_BREACHED
    message     TEXT,
    acknowledged BOOLEAN DEFAULT FALSE,
    created_at  TIMESTAMPTZ DEFAULT NOW()
);
```

---

## 5. API Design

### Service Request Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/requests` | Create new request (triggers AI analysis) |
| GET | `/requests` | List all requests (filter: status, category, priority) |
| GET | `/requests/{id}` | Get single request detail |
| PUT | `/requests/{id}/status` | Update lifecycle status |
| PUT | `/requests/{id}/assign` | Assign to agent |
| GET | `/dashboard` | Stats: counts by status/priority, SLA metrics |

### AI Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/ai/analyze` | Analyze description → return priority, category, summary, resolution |
| POST | `/ai/chat` | Conversational intake → returns structured request payload |

### WebSocket

| Path | Description |
|---|---|
| `WS /ws/alerts` | Push real-time alerts to connected clients |
| `WS /ws/requests` | Push request status change events |

### Sample Request Payload

```json
POST /requests
{
  "title": "Server down",
  "description": "Main exam server is not responding during finals",
  "category": "AUTO",
  "priority": "AUTO",
  "location": "Lab 3",
  "timestamp": "2026-03-27T10:30:00"
}
```

### Sample AI Analyze Response

```json
{
  "predicted_priority": "CRITICAL",
  "predicted_category": "Infrastructure",
  "summary": "Exam server unresponsive during active finals session",
  "resolution_steps": [
    "Immediately notify IT admin on duty",
    "Check server power and network connectivity",
    "Restart server services or failover to backup",
    "Notify affected students and staff"
  ],
  "confidence": 0.95
}
```

---

## 6. AI & GenAI Feature Implementation

### A. AI Feature: Priority Prediction + Category Classification
**Approach:** OpenAI API with structured output (JSON mode)

When `POST /requests` is called with `priority: "AUTO"` or `category: "AUTO"`, the system calls OpenAI with the description and returns predicted values before saving to DB.

```
Model: gpt-4o
Response format: { "type": "json_object" }

System prompt:
"You are a service request classifier. Analyze the request and return JSON:
 - priority: LOW | MEDIUM | HIGH | CRITICAL
 - category: IT | Maintenance | Security | Facilities | Other
 - summary: one-line summary
 - confidence: 0.0-1.0"

User: {description}
```

### B. GenAI Feature: Agentic Workflow (Option 2)

On every new request creation, an AI Agent runs automatically:

```
Agent Steps:
1. ANALYZE    → Call OpenAI gpt-4o to analyze description
2. CLASSIFY   → Assign priority + category
3. ALERT      → If CRITICAL, publish alert event to Redis → push via WebSocket
4. ASSIGN     → Auto-assign to available agent based on category
5. RESOLVE    → Generate resolution steps and store in DB
6. NOTIFY     → Push real-time update to frontend
```

This runs as a FastAPI `BackgroundTask` — non-blocking, triggered on every request creation.

### C. GenAI Feature: AI Chat Assistant (Option 3)

`POST /ai/chat` accepts natural language and returns a structured request:

```
User: "The printer in Room 201 is making weird noises and won't print"
AI:   {
        "title": "Printer malfunction - Room 201",
        "description": "Printer producing abnormal noise, printing non-functional",
        "category": "Maintenance",
        "priority": "MEDIUM",
        "location": "Room 201"
      }
```

---

## 7. Request Lifecycle & State Machine

```
                    ┌─────────┐
     [created]      │   NEW   │
    ─────────────►  │         │
                    └────┬────┘
                         │ assign agent
                         ▼
                    ┌──────────┐
                    │ ASSIGNED │
                    └────┬─────┘
                         │ agent starts work
                         ▼
                    ┌─────────────┐
                    │ IN_PROGRESS │
                    └──────┬──────┘
                           │ work done
                           ▼
                    ┌───────────┐
                    │ COMPLETED │
                    └───────────┘

SLA Monitor (background):
  - Every 5 min: check requests where sla_deadline < NOW() and status != COMPLETED
  - Mark sla_breached = TRUE
  - Publish SLA_BREACH alert → WebSocket push
  - Auto-escalate priority to CRITICAL
```

---

## 8. Project Structure

```
AI-Powered-Smart-Service-Request-Platform/
├── backend/
│   ├── app/
│   │   ├── main.py                  # FastAPI app entry point
│   │   ├── config.py                # Settings (Neon DB URL, OpenAI API key)
│   │   ├── models/
│   │   │   ├── request.py           # SQLAlchemy models
│   │   │   └── alert.py
│   │   ├── schemas/
│   │   │   ├── request.py           # Pydantic schemas
│   │   │   └── ai.py
│   │   ├── routers/
│   │   │   ├── requests.py          # /requests endpoints
│   │   │   ├── ai.py                # /ai/analyze, /ai/chat
│   │   │   ├── dashboard.py         # /dashboard
│   │   │   └── websocket.py         # WS /ws/alerts
│   │   ├── services/
│   │   │   ├── request_service.py   # Core CRUD logic
│   │   │   ├── ai_agent.py          # Agentic workflow
│   │   │   ├── openai_client.py     # OpenAI API wrapper
│   │   │   ├── alert_service.py     # Alert publishing
│   │   │   └── sla_scheduler.py     # Background SLA checker
│   │   └── db/
│   │       ├── database.py          # DB connection
│   │       └── migrations/          # Alembic migrations
│   ├── requirements.txt
│   └── Dockerfile
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Dashboard.tsx        # Stats overview
│   │   │   ├── RequestList.tsx      # Filtered request table
│   │   │   ├── RequestForm.tsx      # Create request + AI preview
│   │   │   ├── RequestDetail.tsx    # Full detail + AI suggestions
│   │   │   ├── ChatAssistant.tsx    # AI chat intake
│   │   │   └── AlertBanner.tsx      # Real-time alert display
│   │   ├── hooks/
│   │   │   └── useWebSocket.ts      # WS connection hook
│   │   ├── api/
│   │   │   └── client.ts            # Axios API client
│   │   └── App.tsx
│   ├── package.json
│   └── Dockerfile
│
├── docker-compose.yml
├── ARCHITECTURE.md
└── README.md
```

---

## 9. Key Flows

### Flow 1: Smart Request Creation

```
User fills form (title + description)
    → Frontend calls POST /ai/analyze (preview AI suggestions)
    → User confirms / adjusts
    → Frontend calls POST /requests
    → Backend saves to DB
    → BackgroundTask: Agentic Workflow runs
        → Claude analyzes
        → Assigns priority + category
        → If CRITICAL → alert pushed via WebSocket
        → Resolution steps stored
    → Frontend receives real-time update
```

### Flow 2: AI Chat Intake

```
User types: "WiFi is down in the library"
    → POST /ai/chat
    → Claude returns structured payload
    → Frontend pre-fills request form
    → User confirms → POST /requests
```

### Flow 3: SLA Breach

```
SLA Scheduler (every 5 min):
    → Query: requests past deadline, not COMPLETED
    → Mark sla_breached = TRUE
    → Auto-escalate priority to CRITICAL
    → Create alert record
    → Publish to Redis channel
    → WebSocket broadcasts to all connected clients
```

---

## 10. Mandatory vs Optional Features Chosen

| Feature | Status | Implementation |
|---|---|---|
| Service Request CRUD | MUST | FastAPI + PostgreSQL |
| Request Tracking + Filters | MUST | GET /requests with query params |
| Lifecycle Management | MUST | Status state machine |
| Event & Alert System | MUST | Redis + WebSocket |
| AI Priority Prediction | MUST (AI) | OpenAI gpt-4o JSON mode |
| AI Category Classification | MUST (AI) | Combined with priority prompt |
| Agentic Workflow | MUST (GenAI) | BackgroundTask agent pipeline |
| AI Chat Assistant | MUST (GenAI) | /ai/chat endpoint |
| Real-Time Updates | OPTIONAL | WebSocket (included) |
| SLA Tracking & Auto-Escalation | OPTIONAL | Background scheduler (included) |
| Notification System | OPTIONAL | WebSocket alerts (included) |
| Cloud Deployment | OPTIONAL | Docker Compose + Render |

---

## 11. Environment Variables

```env
# Backend .env
DATABASE_URL=postgresql://user:pass@ep-xxxx.neon.tech/service_platform?sslmode=require
REDIS_URL=redis://localhost:6379
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o
SLA_DEFAULT_HOURS=24
CORS_ORIGINS=http://localhost:3000
```

### Neon DB Connection Notes
- Neon provides a standard PostgreSQL connection string
- Always append `?sslmode=require` to the connection URL
- Use **connection pooling** URL (port 5432) for serverless/FastAPI — found in Neon dashboard under "Connection pooling"
- SQLAlchemy connect string: `postgresql+asyncpg://...` for async FastAPI
