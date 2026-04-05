from __future__ import annotations
import uuid
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.alert import Alert
from app.db.database import AsyncSessionLocal
from app.routers.websocket import manager


async def create_alert(
    db: AsyncSession,
    request_id: uuid.UUID,
    alert_type: str,
    message: str,
) -> Alert:
    alert = Alert(
        request_id=request_id,
        alert_type=alert_type,
        message=message,
    )
    db.add(alert)
    await db.commit()
    await db.refresh(alert)

    # Push to all WebSocket clients
    await manager.broadcast({
        "type": alert_type,
        "request_id": str(request_id),
        "message": message,
    })

    return alert


async def create_alert_standalone(
    request_id: uuid.UUID,
    alert_type: str,
    message: str,
) -> None:
    """Fire an alert from outside a request context (e.g., scheduler)."""
    async with AsyncSessionLocal() as db:
        await create_alert(db, request_id, alert_type, message)
