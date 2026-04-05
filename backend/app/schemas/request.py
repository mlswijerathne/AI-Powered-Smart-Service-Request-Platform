from __future__ import annotations
import uuid
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, field_validator


VALID_STATUSES = {"NEW", "ASSIGNED", "IN_PROGRESS", "COMPLETED"}
VALID_PRIORITIES = {"LOW", "MEDIUM", "HIGH", "CRITICAL", "AUTO"}


class RequestCreate(BaseModel):
    title: str
    description: str
    category: Optional[str] = "AUTO"
    priority: Optional[str] = "AUTO"
    location: Optional[str] = None
    timestamp: Optional[datetime] = None

    @field_validator("priority")
    @classmethod
    def validate_priority(cls, v: str) -> str:
        val = (v or "AUTO").upper()
        if val not in VALID_PRIORITIES:
            raise ValueError(f"priority must be one of {VALID_PRIORITIES}")
        return val


class RequestStatusUpdate(BaseModel):
    status: str

    @field_validator("status")
    @classmethod
    def validate_status(cls, v: str) -> str:
        val = v.upper()
        if val not in VALID_STATUSES:
            raise ValueError(f"status must be one of {VALID_STATUSES}")
        return val


class RequestAssign(BaseModel):
    assigned_to: str


class RequestOut(BaseModel):
    id: uuid.UUID
    title: str
    description: str
    category: Optional[str]
    priority: str
    location: Optional[str]
    status: str
    assigned_to: Optional[str]
    ai_summary: Optional[str]
    ai_resolution_steps: Optional[str]
    sla_deadline: Optional[datetime]
    sla_breached: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
