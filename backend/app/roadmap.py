import json
from typing import Literal
from uuid import UUID

import psycopg
from fastapi import APIRouter, HTTPException
from openai import APIError, AsyncOpenAI
from psycopg.types.json import Jsonb
from pydantic import BaseModel, Field

from app.config import settings

router = APIRouter(prefix="/api/roadmaps", tags=["Roadmaps"])

UserLevel = Literal["beginner", "intermediate"]
RoadmapGoal = Literal["job", "project", "learning"]

ROADMAP_SYSTEM_PROMPT = """
You are an expert AI curriculum designer for an AI learning platform.
Generate practical, personalized roadmaps for learners studying AI agents,
AI workflows, MCP, skills, and applied AI product building.

Return only valid JSON. Do not wrap it in markdown.
""".strip()

ROADMAP_RESPONSE_FORMAT = {
    "format": {
        "type": "json_schema",
        "name": "generated_ai_roadmap",
        "strict": True,
        "schema": {
            "type": "object",
            "additionalProperties": False,
            "required": ["title", "summary", "topics", "timeline", "suggested_projects"],
            "properties": {
                "title": {"type": "string"},
                "summary": {"type": "string"},
                "topics": {
                    "type": "array",
                    "minItems": 3,
                    "maxItems": 8,
                    "items": {
                        "type": "object",
                        "additionalProperties": False,
                        "required": ["title", "description", "outcome"],
                        "properties": {
                            "title": {"type": "string"},
                            "description": {"type": "string"},
                            "outcome": {"type": "string"},
                        },
                    },
                },
                "timeline": {
                    "type": "array",
                    "minItems": 3,
                    "maxItems": 8,
                    "items": {
                        "type": "object",
                        "additionalProperties": False,
                        "required": ["phase", "focus", "duration", "deliverable"],
                        "properties": {
                            "phase": {"type": "string"},
                            "focus": {"type": "string"},
                            "duration": {"type": "string"},
                            "deliverable": {"type": "string"},
                        },
                    },
                },
                "suggested_projects": {
                    "type": "array",
                    "minItems": 2,
                    "maxItems": 6,
                    "items": {
                        "type": "object",
                        "additionalProperties": False,
                        "required": ["title", "description", "difficulty"],
                        "properties": {
                            "title": {"type": "string"},
                            "description": {"type": "string"},
                            "difficulty": {
                                "type": "string",
                                "enum": ["beginner", "intermediate"],
                            },
                        },
                    },
                },
            },
        },
    },
}


class RoadmapGenerateRequest(BaseModel):
    level: UserLevel
    goal: RoadmapGoal
    user_id: UUID | None = None


class RoadmapTopic(BaseModel):
    title: str
    description: str
    outcome: str


class RoadmapTimelineItem(BaseModel):
    phase: str
    focus: str
    duration: str
    deliverable: str


class RoadmapProject(BaseModel):
    title: str
    description: str
    difficulty: UserLevel


class GeneratedRoadmap(BaseModel):
    title: str
    summary: str
    topics: list[RoadmapTopic] = Field(min_length=3, max_length=8)
    timeline: list[RoadmapTimelineItem] = Field(min_length=3, max_length=8)
    suggested_projects: list[RoadmapProject] = Field(min_length=2, max_length=6)


class RoadmapGenerateResponse(BaseModel):
    generation_id: UUID
    roadmap_id: UUID | None
    roadmap: GeneratedRoadmap


def _roadmap_prompt(payload: RoadmapGenerateRequest) -> str:
    return f"""
Create a personalized AI learning roadmap.

Learner level: {payload.level}
Learner goal: {payload.goal}

The roadmap must include:
- topics: title, description, outcome
- timeline: phase, focus, duration, deliverable
- suggested_projects: title, description, difficulty

Use this JSON shape exactly:
{{
  "title": "string",
  "summary": "string",
  "topics": [
    {{"title": "string", "description": "string", "outcome": "string"}}
  ],
  "timeline": [
    {{"phase": "string", "focus": "string", "duration": "string", "deliverable": "string"}}
  ],
  "suggested_projects": [
    {{"title": "string", "description": "string", "difficulty": "beginner or intermediate"}}
  ]
}}
""".strip()


def _parse_roadmap(raw_output: str) -> GeneratedRoadmap:
    try:
        parsed = json.loads(raw_output)
        return GeneratedRoadmap.model_validate(parsed)
    except (json.JSONDecodeError, ValueError) as exc:
        raise HTTPException(
            status_code=502,
            detail="The roadmap generator returned invalid structured data.",
        ) from exc


def _save_roadmap_generation(
    payload: RoadmapGenerateRequest,
    roadmap: GeneratedRoadmap,
) -> tuple[UUID, UUID | None]:
    roadmap_id: UUID | None = None

    try:
        with psycopg.connect(settings.database_url, connect_timeout=5) as connection:
            with connection.cursor() as cursor:
                if payload.user_id:
                    cursor.execute(
                        """
                        INSERT INTO learning_roadmaps (
                            user_id,
                            title,
                            description,
                            target_skill
                        )
                        VALUES (%s, %s, %s, %s)
                        RETURNING id
                        """,
                        (
                            payload.user_id,
                            roadmap.title,
                            roadmap.summary,
                            payload.goal,
                        ),
                    )
                    roadmap_id = cursor.fetchone()[0]

                cursor.execute(
                    """
                    INSERT INTO roadmap_generations (
                        user_id,
                        roadmap_id,
                        user_level,
                        goal,
                        title,
                        summary,
                        topics,
                        timeline,
                        suggested_projects
                    )
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                    RETURNING id
                    """,
                    (
                        payload.user_id,
                        roadmap_id,
                        payload.level,
                        payload.goal,
                        roadmap.title,
                        roadmap.summary,
                        Jsonb([topic.model_dump() for topic in roadmap.topics]),
                        Jsonb([item.model_dump() for item in roadmap.timeline]),
                        Jsonb(
                            [
                                project.model_dump()
                                for project in roadmap.suggested_projects
                            ]
                        ),
                    ),
                )
                generation_id = cursor.fetchone()[0]

            connection.commit()
    except psycopg.Error as exc:
        raise HTTPException(
            status_code=503,
            detail="Could not store generated roadmap in PostgreSQL.",
        ) from exc

    return generation_id, roadmap_id


@router.post("/generate", response_model=RoadmapGenerateResponse)
async def generate_roadmap(payload: RoadmapGenerateRequest) -> RoadmapGenerateResponse:
    if not settings.openai_api_key or settings.openai_api_key == "your_openai_api_key_here":
        raise HTTPException(
            status_code=503,
            detail="OPENAI_API_KEY is not configured on the backend.",
        )

    client = AsyncOpenAI(api_key=settings.openai_api_key)

    try:
        response = await client.responses.create(
            model=settings.openai_model,
            instructions=ROADMAP_SYSTEM_PROMPT,
            input=_roadmap_prompt(payload),
            text=ROADMAP_RESPONSE_FORMAT,
            max_output_tokens=1_200,
        )
    except APIError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    roadmap = _parse_roadmap(response.output_text.strip())
    generation_id, roadmap_id = _save_roadmap_generation(payload, roadmap)

    return RoadmapGenerateResponse(
        generation_id=generation_id,
        roadmap_id=roadmap_id,
        roadmap=roadmap,
    )
