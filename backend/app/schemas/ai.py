from __future__ import annotations
from typing import Optional
from pydantic import BaseModel


class AnalyzeRequest(BaseModel):
    description: str


class AnalyzeResponse(BaseModel):
    priority: str
    category: str
    summary: str
    resolution_steps: list[str]
    confidence: float


class ChatRequest(BaseModel):
    message: str


class ChatResponse(BaseModel):
    title: str
    description: str
    category: str
    priority: str
    location: Optional[str] = None
    ai_processed: bool = True
