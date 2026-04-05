"""
Background SLA scheduler — runs every 5 minutes.
Checks for requests past their SLA deadline and auto-escalates to CRITICAL.
"""
from __future__ import annotations
import logging
from datetime import datetime, timezone

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from sqlalchemy import select

from app.db.database import AsyncSessionLocal
from app.models.request import Request

logger = logging.getLogger(__name__)
_scheduler: AsyncIOScheduler | None = None


async def _check_sla_breaches() -> None:
    logger.info("[SLA] Running SLA breach check")
    async with AsyncSessionLocal() as db:
        now = datetime.now(timezone.utc)
        stmt = select(Request).where(
            Request.sla_deadline < now,
            Request.sla_breached == False,  # noqa: E712
            Request.status != "COMPLETED",
        )
        result = await db.execute(stmt)
        breached = result.scalars().all()

        for req in breached:
            req.sla_breached = True
            req.priority = "CRITICAL"
            req.updated_at = now

            from app.services.alert_service import create_alert
            await create_alert(
                db,
                request_id=req.id,
                alert_type="SLA_BREACHED",
                message=f"SLA breached for: {req.title} (ID: {req.id})",
            )
            logger.warning("[SLA] Breached: %s — escalated to CRITICAL", req.id)

        if breached:
            await db.commit()
        logger.info("[SLA] Check done. Breaches found: %d", len(breached))


def start_scheduler() -> None:
    global _scheduler
    _scheduler = AsyncIOScheduler()
    _scheduler.add_job(_check_sla_breaches, "interval", minutes=5, id="sla_check")
    _scheduler.start()
    logger.info("[SLA] Scheduler started")


def stop_scheduler() -> None:
    global _scheduler
    if _scheduler:
        _scheduler.shutdown(wait=False)
        logger.info("[SLA] Scheduler stopped")
