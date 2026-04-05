from __future__ import annotations
import uuid
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.database import get_db
from app.schemas.request import RequestCreate, RequestStatusUpdate, RequestAssign, RequestOut
from app.services import request_service

router = APIRouter()


@router.post("", response_model=RequestOut, status_code=201)
async def create_request(
    body: RequestCreate,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
):
    data = body.model_dump()
    # If priority/category is AUTO, set placeholder until AI fills it
    if data.get("priority") == "AUTO":
        data["priority"] = "MEDIUM"
    if data.get("category") == "AUTO":
        data["category"] = None

    req = await request_service.create_request(db, data)

    # Trigger agentic workflow in background
    try:
        from app.services.ai_agent import run_agent
        background_tasks.add_task(run_agent, req.id)
    except ImportError:
        pass

    return req


@router.get("", response_model=list[RequestOut])
async def list_requests(
    status: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
):
    return await request_service.get_requests(db, status, category, priority)


@router.get("/{request_id}", response_model=RequestOut)
async def get_request(request_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    req = await request_service.get_request_by_id(db, request_id)
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    return req


@router.put("/{request_id}/status", response_model=RequestOut)
async def update_status(
    request_id: uuid.UUID,
    body: RequestStatusUpdate,
    db: AsyncSession = Depends(get_db),
):
    req = await request_service.update_status(db, request_id, body.status)
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    return req


@router.put("/{request_id}/assign", response_model=RequestOut)
async def assign_request(
    request_id: uuid.UUID,
    body: RequestAssign,
    db: AsyncSession = Depends(get_db),
):
    req = await request_service.assign_request(db, request_id, body.assigned_to)
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    return req
