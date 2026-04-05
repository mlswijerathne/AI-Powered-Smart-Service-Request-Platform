from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import APIRouter, Depends

from app.db.database import get_db
from app.models.request import Request

router = APIRouter()


@router.get("")
async def get_dashboard(db: AsyncSession = Depends(get_db)):
    total = await db.scalar(select(func.count()).select_from(Request))

    status_rows = await db.execute(
        select(Request.status, func.count()).group_by(Request.status)
    )
    by_status = {row[0]: row[1] for row in status_rows}

    priority_rows = await db.execute(
        select(Request.priority, func.count()).group_by(Request.priority)
    )
    by_priority = {row[0]: row[1] for row in priority_rows}

    sla_breached = await db.scalar(
        select(func.count()).select_from(Request).where(Request.sla_breached == True)  # noqa: E712
    )

    return {
        "total_requests": total,
        "by_status": by_status,
        "by_priority": by_priority,
        "sla_breached": sla_breached,
    }
