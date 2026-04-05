# AI-Powered Smart Service Request Platform

An intelligent service request management system built for **NSBM Hackathon 2026**. It combines a FastAPI backend, React web frontend, and Expo mobile app with OpenAI-powered AI features including auto-classification, priority prediction, agentic workflows, and a conversational chat assistant.

---

## Features

- **AI Auto-Classification** — Automatically predicts priority (LOW / MEDIUM / HIGH / CRITICAL) and category (IT / Maintenance / Security / Facilities) from request descriptions using GPT-4o
- **Agentic Workflow** — On every new request, a background AI agent analyzes, classifies, assigns, generates resolution steps, and triggers alerts — all non-blocking
- **AI Chat Assistant** — Type a natural-language problem; the AI converts it into a structured service request
- **Real-Time Alerts** — WebSocket-based live notifications for CRITICAL requests and SLA breaches
- **SLA Tracking & Auto-Escalation** — Background scheduler checks deadlines every 5 minutes and auto-escalates overdue requests to CRITICAL
- **Dashboard** — Live stats by status, priority, and SLA health
- **Mobile App** — Full-featured Expo (React Native) mobile client

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend API | Python FastAPI |
| Frontend | React + TypeScript + Tailwind CSS |
| Mobile | Expo (React Native) |
| Database | Neon DB (Serverless PostgreSQL) |
| Cache / Pub-Sub | Redis |
| AI / LLM | OpenAI API (gpt-4o) |
| Real-Time | WebSocket (FastAPI native) |
| Deployment | Docker Compose |

---

## Project Structure

```
AI-Powered-Smart-Service-Request-Platform/
├── backend/
│   ├── app/
│   │   ├── main.py                  # FastAPI app entry point
│   │   ├── config.py                # Settings (DB URL, OpenAI key)
│   │   ├── models/                  # SQLAlchemy models
│   │   ├── schemas/                 # Pydantic schemas
│   │   ├── routers/                 # API route handlers
│   │   └── services/
│   │       ├── ai_agent.py          # Agentic workflow pipeline
│   │       ├── openai_client.py     # OpenAI API wrapper
│   │       ├── alert_service.py     # Alert publishing
│   │       └── sla_scheduler.py     # Background SLA checker
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/              # Dashboard, RequestList, ChatAssistant, etc.
│   │   ├── hooks/useWebSocket.ts    # WebSocket connection hook
│   │   └── api/client.ts            # Axios API client
│   ├── package.json
│   └── Dockerfile
├── mobile/                          # Expo React Native app
├── docker-compose.yml
└── ARCHITECTURE.md
```

---

## API Overview

### Service Requests
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/requests` | Create request (triggers AI analysis) |
| `GET` | `/requests` | List with filters (status, category, priority) |
| `GET` | `/requests/{id}` | Get request detail |
| `PUT` | `/requests/{id}/status` | Update lifecycle status |
| `PUT` | `/requests/{id}/assign` | Assign to agent |
| `GET` | `/dashboard` | Stats and SLA metrics |

### AI Endpoints
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/ai/analyze` | Analyze description → priority, category, summary, resolution steps |
| `POST` | `/ai/chat` | Natural language → structured request payload |

### WebSocket
| Path | Description |
|---|---|
| `WS /ws/alerts` | Real-time alert stream |
| `WS /ws/requests` | Request status change events |

---

## Getting Started

### Prerequisites
- Python 3.11+
- Node.js 18+
- Docker & Docker Compose
- OpenAI API key
- Neon DB account (or any PostgreSQL instance)
- Redis

### 1. Clone the repo

```bash
git clone https://github.com/your-username/AI-Powered-Smart-Service-Request-Platform.git
cd AI-Powered-Smart-Service-Request-Platform
```

### 2. Configure environment

Create `backend/.env`:

```env
DATABASE_URL=postgresql+asyncpg://user:pass@ep-xxxx.neon.tech/service_platform?sslmode=require
REDIS_URL=redis://localhost:6379
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o
SLA_DEFAULT_HOURS=24
CORS_ORIGINS=http://localhost:3000
```

### 3. Run with Docker Compose

```bash
docker-compose up --build
```

- Backend API: `http://localhost:8000`
- Frontend: `http://localhost:3000`
- API Docs: `http://localhost:8000/docs`

### 4. Run manually (without Docker)

**Backend:**
```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

**Mobile:**
```bash
cd mobile
npm install
npx expo start
```

---

## How It Works

### Smart Request Creation
1. User fills in title + description
2. Frontend previews AI suggestions via `POST /ai/analyze`
3. User confirms → `POST /requests`
4. Backend saves to DB and fires a background AI agent
5. Agent classifies, assigns, generates resolution steps, triggers alerts if CRITICAL
6. Frontend receives live update via WebSocket

### AI Chat Intake
1. User types: *"WiFi is down in the library"*
2. `POST /ai/chat` → GPT-4o returns structured payload
3. Frontend pre-fills the request form
4. User confirms → request is created

### SLA Auto-Escalation
- Every 5 minutes the SLA scheduler queries overdue incomplete requests
- Marks `sla_breached = TRUE`, escalates priority to CRITICAL
- Publishes alert to Redis → broadcast to all WebSocket clients

---

## Request Lifecycle

```
NEW → ASSIGNED → IN_PROGRESS → COMPLETED
```

SLA monitor runs in the background and auto-escalates any request past its deadline.

---

## License

MIT
