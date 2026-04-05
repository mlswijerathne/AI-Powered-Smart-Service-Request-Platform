"""
Agentic Workflow — runs as a background task on every new request.

Steps:
  1. ANALYZE   — call OpenAI to classify the request
  2. CLASSIFY  — persist priority, category, summary, resolution steps
  3. ALERT     — if CRITICAL, fire an alert
  4. ASSIGN    — auto-assign based on category
  5. NOTIFY    — broadcast status update via WebSocket
"""
from __future__ import annotations
import uuid
import logging

from app.db.database import AsyncSessionLocal
from app.services.openai_client import analyze_request
from app.services import request_service
from app.routers.websocket import manager

logger = logging.getLogger(__name__)

CATEGORY_AGENTS = {
    "IT": "it-team@support.local",
    "Maintenance": "maintenance@support.local",
    "Security": "security@support.local",
    "Facilities": "facilities@support.local",
    "Other": "general@support.local",
}


async def run_agent(request_id: uuid.UUID) -> None:
    logger.info("[Agent] Starting for request %s", request_id)

    async with AsyncSessionLocal() as db:
        # Step 1 — fetch request
        req = await request_service.get_request_by_id(db, request_id)
        if not req:
            logger.warning("[Agent] Request %s not found", request_id)
            return

        # Step 2 — ANALYZE with OpenAI
        try:
            ai_result = await analyze_request(req.description)
        except Exception as e:
            logger.error("[Agent] OpenAI call failed: %s", e)
            return

        priority = ai_result.get("priority", "MEDIUM").upper()
        category = ai_result.get("category", "Other")
        summary = ai_result.get("summary", "")
        steps = ai_result.get("resolution_steps", [])
        resolution_steps = "\n".join(f"{i+1}. {s}" for i, s in enumerate(steps))

        # Step 3 — CLASSIFY: persist AI fields
        req = await request_service.update_ai_fields(
            db, req, priority, category, summary, resolution_steps
        )
        logger.info("[Agent] Classified as %s / %s", priority, category)

        # Step 4 — ALERT if CRITICAL
        if priority == "CRITICAL":
            from app.services.alert_service import create_alert
            await create_alert(
                db,
                request_id=req.id,
                alert_type="CRITICAL_CREATED",
                message=f"CRITICAL request: {req.title} — {summary}",
            )
            logger.info("[Agent] CRITICAL alert fired")

        # Step 5 — ASSIGN based on category
        agent_email = CATEGORY_AGENTS.get(category, "general@support.local")
        req = await request_service.assign_request(db, req.id, agent_email)
        logger.info("[Agent] Assigned to %s", agent_email)

        # Step 6 — NOTIFY via WebSocket
        await manager.broadcast({
            "type": "REQUEST_UPDATED",
            "request_id": str(req.id),
            "priority": req.priority,
            "category": req.category,
            "status": req.status,
            "assigned_to": req.assigned_to,
        })
        logger.info("[Agent] Done for request %s", request_id)
