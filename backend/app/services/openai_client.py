from __future__ import annotations
import json
from openai import AsyncOpenAI
from app.config import settings

_client: AsyncOpenAI | None = None


def get_client() -> AsyncOpenAI:
    global _client
    if _client is None:
        _client = AsyncOpenAI(api_key=settings.openai_api_key)
    return _client


ANALYZE_SYSTEM = """You are a smart service request classifier for an IT/facilities management platform.
Analyze the request description and return ONLY valid JSON with these fields:
- priority: one of LOW, MEDIUM, HIGH, CRITICAL
- category: one of IT, Maintenance, Security, Facilities, Other
- summary: one concise sentence summarizing the issue
- resolution_steps: array of 3-5 actionable resolution steps (strings)
- confidence: float between 0.0 and 1.0

Prioritization guide:
- CRITICAL: system outages during exams/events, security breaches, safety hazards
- HIGH: service disruptions affecting many users
- MEDIUM: degraded service, single-user issues
- LOW: cosmetic issues, minor requests"""

CHAT_SYSTEM = """You are a helpful assistant for a service request platform.
The user will describe an issue in natural language. Extract and return ONLY valid JSON:
- title: short descriptive title (max 10 words)
- description: concise description of the issue
- category: one of IT, Maintenance, Security, Facilities, Other
- priority: one of LOW, MEDIUM, HIGH, CRITICAL
- location: location if mentioned, else null

Return only the JSON object, no other text."""


async def analyze_request(description: str) -> dict:
    client = get_client()
    response = await client.chat.completions.create(
        model=settings.openai_model,
        response_format={"type": "json_object"},
        messages=[
            {"role": "system", "content": ANALYZE_SYSTEM},
            {"role": "user", "content": f"Request description: {description}"},
        ],
        temperature=0.2,
    )
    return json.loads(response.choices[0].message.content)


async def chat_to_request(user_message: str) -> dict:
    client = get_client()
    response = await client.chat.completions.create(
        model=settings.openai_model,
        response_format={"type": "json_object"},
        messages=[
            {"role": "system", "content": CHAT_SYSTEM},
            {"role": "user", "content": user_message},
        ],
        temperature=0.3,
    )
    return json.loads(response.choices[0].message.content)
