from fastapi import APIRouter, HTTPException
from app.schemas.ai import AnalyzeRequest, AnalyzeResponse, ChatRequest, ChatResponse
from app.services.openai_client import analyze_request, chat_to_request

router = APIRouter()


@router.post("/analyze", response_model=AnalyzeResponse)
async def analyze(body: AnalyzeRequest):
    try:
        result = await analyze_request(body.description)
        return AnalyzeResponse(
            priority=result.get("priority", "MEDIUM"),
            category=result.get("category", "Other"),
            summary=result.get("summary", ""),
            resolution_steps=result.get("resolution_steps", []),
            confidence=result.get("confidence", 0.8),
        )
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"AI service error: {str(e)}")


@router.post("/chat", response_model=ChatResponse)
async def chat(body: ChatRequest):
    try:
        result = await chat_to_request(body.message)
        return ChatResponse(
            title=result.get("title", "Service Request"),
            description=result.get("description", body.message),
            category=result.get("category", "Other"),
            priority=result.get("priority", "MEDIUM"),
            location=result.get("location"),
            ai_processed=True,
        )
    except Exception:
        # AI unavailable — return a plain request from the raw message
        words = body.message.split()
        title = " ".join(words[:8]) if len(words) > 8 else body.message
        return ChatResponse(
            title=title.capitalize(),
            description=body.message,
            category="Other",
            priority="MEDIUM",
            location=None,
            ai_processed=False,
        )
