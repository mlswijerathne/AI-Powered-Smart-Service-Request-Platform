from __future__ import annotations
import uuid
from datetime import datetime, timedelta, timezone
from typing import Optional

from sqlalchemy import select, and_
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.request import Request
from app.models.alert import AuditLog
from app.config import settings


async def create_request(db: AsyncSession, data: dict) -> Request:
    sla_deadline = datetime.now(timezone.utc) + timedelta(hours=settings.sla_default_hours)
    req = Request(
        title=data["title"],
        description=data["description"],
        category=data.get("category"),
        priority=data.get("priority", "MEDIUM"),
        location=data.get("location"),
        sla_deadline=sla_deadline,
    )
    db.add(req)
    await db.commit()
    await db.refresh(req)
    return req


async def get_requests(
    db: AsyncSession,
    status: Optional[str] = None,
    category: Optional[str] = None,
    priority: Optional[str] = None,
) -> list[Request]:
    filters = []
    if status:
        filters.append(Request.status == status.upper())
    if category:
        filters.append(Request.category == category)
    if priority:
        filters.append(Request.priority == priority.upper())

    stmt = select(Request).order_by(Request.created_at.desc())
    if filters:
        stmt = stmt.where(and_(*filters))

    result = await db.execute(stmt)
    return list(result.scalars().all())


async def get_request_by_id(db: AsyncSession, request_id: uuid.UUID) -> Optional[Request]:
    result = await db.execute(select(Request).where(Request.id == request_id))
    return result.scalar_one_or_none()


async def update_status(
    db: AsyncSession, request_id: uuid.UUID, new_status: str, actor: str = "system"
) -> Optional[Request]:
    req = await get_request_by_id(db, request_id)
    if not req:
        return None
    old_status = req.status
    req.status = new_status
    req.updated_at = datetime.now(timezone.utc)

    log = AuditLog(
        request_id=req.id,
        action="STATUS_CHANGED",
        old_value=old_status,
        new_value=new_status,
        actor=actor,
    )
    db.add(log)
    await db.commit()
    await db.refresh(req)
    return req


async def assign_request(
    db: AsyncSession, request_id: uuid.UUID, assigned_to: str
) -> Optional[Request]:
    req = await get_request_by_id(db, request_id)
    if not req:
        return None
    req.assigned_to = assigned_to
    req.status = "ASSIGNED"
    req.updated_at = datetime.now(timezone.utc)

    log = AuditLog(
        request_id=req.id,
        action="ASSIGNED",
        old_value=None,
        new_value=assigned_to,
        actor="system",
    )
    db.add(log)
    await db.commit()
    await db.refresh(req)
    return req


async def update_ai_fields(
    db: AsyncSession,
    req: Request,
    priority: str,
    category: str,
    summary: str,
    resolution_steps: str,
) -> Request:
    req.priority = priority
    req.category = category
    req.ai_summary = summary
    req.ai_resolution_steps = resolution_steps
    req.updated_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(req)
    return req
