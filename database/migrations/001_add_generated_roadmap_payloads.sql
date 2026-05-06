CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS roadmap_generations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    roadmap_id UUID REFERENCES learning_roadmaps(id) ON DELETE SET NULL,
    user_level user_level NOT NULL,
    goal VARCHAR(40) NOT NULL CHECK (goal IN ('job', 'project', 'learning')),
    title VARCHAR(180) NOT NULL,
    summary TEXT NOT NULL,
    topics JSONB NOT NULL DEFAULT '[]',
    timeline JSONB NOT NULL DEFAULT '[]',
    suggested_projects JSONB NOT NULL DEFAULT '[]',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE roadmap_generations
    ADD COLUMN IF NOT EXISTS title VARCHAR(180) NOT NULL DEFAULT 'Generated roadmap';

ALTER TABLE roadmap_generations
    ADD COLUMN IF NOT EXISTS summary TEXT NOT NULL DEFAULT 'Generated roadmap summary.';

CREATE INDEX IF NOT EXISTS idx_roadmap_generations_user_id
    ON roadmap_generations(user_id);

CREATE INDEX IF NOT EXISTS idx_roadmap_generations_roadmap_id
    ON roadmap_generations(roadmap_id);

CREATE INDEX IF NOT EXISTS idx_roadmap_generations_goal
    ON roadmap_generations(goal);
