from typing import Literal
from uuid import uuid4

from fastapi import APIRouter, HTTPException
from openai import APIError, AsyncOpenAI
from pydantic import BaseModel, Field

from app.config import settings

router = APIRouter(prefix="/api/tutor", tags=["AI Tutor"])

TutorRole = Literal["user", "assistant"]

TUTOR_SYSTEM_PROMPT = """
You are an AI Tutor for an AI learning platform.

You help learners understand AI agents, workflows, MCP, and skills.
Keep answers practical, concise, and beginner-friendly unless the learner asks
for depth. Use examples, checkpoints, and small next steps.

If a learner asks about something outside AI agents, workflows, MCP, or skills,
briefly redirect the answer back to one of those learning areas.
""".strip()

MAX_MEMORY_MESSAGES = 12

conversation_store: dict[str, list[dict[str, str]]] = {}


class TutorChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2_000)
    session_id: str | None = None


class TutorMessage(BaseModel):
    role: TutorRole
    content: str


class TutorChatResponse(BaseModel):
    session_id: str
    reply: str
    messages: list[TutorMessage]


def _get_session_id(session_id: str | None) -> str:
    return session_id or str(uuid4())


def _get_memory(session_id: str) -> list[dict[str, str]]:
    return conversation_store.setdefault(session_id, [])


def _trim_memory(memory: list[dict[str, str]]) -> None:
    if len(memory) > MAX_MEMORY_MESSAGES:
        del memory[: len(memory) - MAX_MEMORY_MESSAGES]


@router.post("/chat", response_model=TutorChatResponse)
async def chat_with_tutor(payload: TutorChatRequest) -> TutorChatResponse:
    if not settings.openai_api_key or settings.openai_api_key == "your_openai_api_key_here":
        raise HTTPException(
            status_code=503,
            detail="OPENAI_API_KEY is not configured on the backend.",
        )

    session_id = _get_session_id(payload.session_id)
    memory = _get_memory(session_id)
    memory.append({"role": "user", "content": payload.message.strip()})
    _trim_memory(memory)

    client = AsyncOpenAI(api_key=settings.openai_api_key)

    try:
        response = await client.responses.create(
            model=settings.openai_model,
            instructions=TUTOR_SYSTEM_PROMPT,
            input=[
                {
                    "role": item["role"],
                    "content": item["content"],
                }
                for item in memory
            ],
            max_output_tokens=700,
        )
    except APIError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    reply = response.output_text.strip()

    if not reply:
        raise HTTPException(
            status_code=502,
            detail="The AI tutor returned an empty response.",
        )

    memory.append({"role": "assistant", "content": reply})
    _trim_memory(memory)

    return TutorChatResponse(
        session_id=session_id,
        reply=reply,
        messages=[TutorMessage(role=item["role"], content=item["content"]) for item in memory],
    )
