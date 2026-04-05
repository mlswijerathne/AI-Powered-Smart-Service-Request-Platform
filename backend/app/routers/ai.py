from fastapi import APIRouter

router = APIRouter()

# Placeholder — full implementation in feature/ai-integration
@router.post("/analyze")
async def analyze():
    return {"message": "AI integration coming soon"}

@router.post("/chat")
async def chat():
    return {"message": "AI chat coming soon"}
