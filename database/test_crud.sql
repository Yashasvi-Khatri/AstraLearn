-- Safe PostgreSQL integration checks for the AI learning platform.
-- Run this against a database where database/schema.sql has already been applied.
-- The script uses a transaction and finishes with ROLLBACK, so test data is not persisted.

BEGIN;

CREATE TEMP TABLE ai_learning_test_ids (
    user_id UUID,
    roadmap_id UUID,
    module_id UUID,
    lesson_id UUID,
    project_id UUID,
    lesson_progress_id UUID,
    project_progress_id UUID,
    ai_session_id UUID,
    user_message_id UUID,
    assistant_message_id UUID,
    roadmap_generation_id UUID
) ON COMMIT DROP;

INSERT INTO ai_learning_test_ids DEFAULT VALUES;

-- Verify required tables exist.
SELECT table_name
FROM information_schema.tables
WHERE table_schema = current_schema()
  AND table_name IN (
      'users',
      'learning_roadmaps',
      'modules',
      'lessons',
      'projects',
      'user_lesson_progress',
      'user_project_progress',
      'ai_interaction_sessions',
      'ai_interaction_messages',
      'roadmap_generations'
  )
ORDER BY table_name;

-- Verify required enum types exist.
SELECT typname
FROM pg_type
WHERE typname IN (
    'user_level',
    'roadmap_status',
    'progress_status',
    'ai_interaction_role'
)
ORDER BY typname;

-- CREATE: user profile.
WITH created_user AS (
    INSERT INTO users (full_name, email, level, goals)
    VALUES (
        'Database Test Learner',
        'db-test+' || gen_random_uuid() || '@example.com',
        'beginner',
        ARRAY['Learn AI agents', 'Build MCP workflows']
    )
    RETURNING id
)
UPDATE ai_learning_test_ids
SET user_id = created_user.id
FROM created_user;

-- CREATE: roadmap, module, lesson, project.
WITH created_roadmap AS (
    INSERT INTO learning_roadmaps (user_id, title, description, target_skill)
    SELECT
        user_id,
        'AI Agent Builder Roadmap',
        'A safe CRUD test roadmap.',
        'AI agents'
    FROM ai_learning_test_ids
    RETURNING id
)
UPDATE ai_learning_test_ids
SET roadmap_id = created_roadmap.id
FROM created_roadmap;

WITH created_module AS (
    INSERT INTO modules (roadmap_id, title, description, position)
    SELECT
        roadmap_id,
        'Agent Foundations',
        'A safe CRUD test module.',
        1
    FROM ai_learning_test_ids
    RETURNING id
)
UPDATE ai_learning_test_ids
SET module_id = created_module.id
FROM created_module;

WITH created_lesson AS (
    INSERT INTO lessons (module_id, title, content, estimated_minutes, position)
    SELECT
        module_id,
        'What is an AI agent?',
        'Agents use models, tools, memory, and workflows to complete tasks.',
        20,
        1
    FROM ai_learning_test_ids
    RETURNING id
)
UPDATE ai_learning_test_ids
SET lesson_id = created_lesson.id
FROM created_lesson;

WITH created_project AS (
    INSERT INTO projects (roadmap_id, module_id, title, description, requirements, difficulty)
    SELECT
        roadmap_id,
        module_id,
        'Build a simple AI tutor workflow',
        'Create a workflow that answers learner questions with context.',
        ARRAY['FastAPI endpoint', 'Chat UI', 'Basic memory'],
        'beginner'
    FROM ai_learning_test_ids
    RETURNING id
)
UPDATE ai_learning_test_ids
SET project_id = created_project.id
FROM created_project;

-- CREATE: user progress.
WITH created_lesson_progress AS (
    INSERT INTO user_lesson_progress (user_id, lesson_id, status, started_at)
    SELECT user_id, lesson_id, 'in_progress', now()
    FROM ai_learning_test_ids
    RETURNING id
)
UPDATE ai_learning_test_ids
SET lesson_progress_id = created_lesson_progress.id
FROM created_lesson_progress;

WITH created_project_progress AS (
    INSERT INTO user_project_progress (user_id, project_id, status, started_at)
    SELECT user_id, project_id, 'in_progress', now()
    FROM ai_learning_test_ids
    RETURNING id
)
UPDATE ai_learning_test_ids
SET project_progress_id = created_project_progress.id
FROM created_project_progress;

-- CREATE: AI interaction history.
WITH created_ai_session AS (
    INSERT INTO ai_interaction_sessions (user_id, roadmap_id, lesson_id, project_id, title)
    SELECT
        user_id,
        roadmap_id,
        lesson_id,
        project_id,
        'CRUD test tutor session'
    FROM ai_learning_test_ids
    RETURNING id
)
UPDATE ai_learning_test_ids
SET ai_session_id = created_ai_session.id
FROM created_ai_session;

WITH created_user_message AS (
    INSERT INTO ai_interaction_messages (session_id, role, content, model_name, token_count, metadata)
    SELECT
        ai_session_id,
        'user',
        'What is MCP?',
        'gpt-test',
        12,
        '{"topic":"mcp","source":"database-test"}'::jsonb
    FROM ai_learning_test_ids
    RETURNING id
)
UPDATE ai_learning_test_ids
SET user_message_id = created_user_message.id
FROM created_user_message;

WITH created_assistant_message AS (
    INSERT INTO ai_interaction_messages (session_id, role, content, model_name, token_count, metadata)
    SELECT
        ai_session_id,
        'assistant',
        'MCP is a protocol for connecting models to tools and context.',
        'gpt-test',
        18,
        '{"topic":"mcp","source":"database-test"}'::jsonb
    FROM ai_learning_test_ids
    RETURNING id
)
UPDATE ai_learning_test_ids
SET assistant_message_id = created_assistant_message.id
FROM created_assistant_message;

WITH created_roadmap_generation AS (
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
    SELECT
        user_id,
        roadmap_id,
        'beginner',
        'project',
        'Generated AI agent roadmap',
        'A generated roadmap for learning by building.',
        '[{"title":"AI agent basics","description":"Learn agent loops, tools, and memory."}]'::jsonb,
        '[{"phase":"Week 1","focus":"Foundations","deliverable":"Agent notes"}]'::jsonb,
        '[{"title":"Simple AI tutor","description":"Build a chat tutor with memory."}]'::jsonb
    FROM ai_learning_test_ids
    RETURNING id
)
UPDATE ai_learning_test_ids
SET roadmap_generation_id = created_roadmap_generation.id
FROM created_roadmap_generation;

-- READ: joined learner dashboard data.
SELECT
    users.email,
    users.level,
    users.goals,
    learning_roadmaps.title AS roadmap_title,
    modules.title AS module_title,
    lessons.title AS lesson_title,
    projects.title AS project_title,
    user_lesson_progress.status AS lesson_status,
    user_project_progress.status AS project_status
FROM ai_learning_test_ids
JOIN users ON users.id = ai_learning_test_ids.user_id
JOIN learning_roadmaps ON learning_roadmaps.id = ai_learning_test_ids.roadmap_id
JOIN modules ON modules.id = ai_learning_test_ids.module_id
JOIN lessons ON lessons.id = ai_learning_test_ids.lesson_id
JOIN projects ON projects.id = ai_learning_test_ids.project_id
JOIN user_lesson_progress ON user_lesson_progress.id = ai_learning_test_ids.lesson_progress_id
JOIN user_project_progress ON user_project_progress.id = ai_learning_test_ids.project_progress_id;

-- UPDATE: mark progress complete and score it.
UPDATE user_lesson_progress
SET status = 'completed',
    score = 95.00,
    completed_at = now(),
    updated_at = now()
WHERE id = (SELECT lesson_progress_id FROM ai_learning_test_ids);

UPDATE user_project_progress
SET status = 'completed',
    submission_url = 'https://example.com/submissions/ai-tutor-workflow',
    feedback = 'Solid MVP flow with clear context handling.',
    score = 88.50,
    completed_at = now(),
    updated_at = now()
WHERE id = (SELECT project_progress_id FROM ai_learning_test_ids);

SELECT
    user_lesson_progress.status AS lesson_status,
    user_lesson_progress.score AS lesson_score,
    user_project_progress.status AS project_status,
    user_project_progress.score AS project_score
FROM ai_learning_test_ids
JOIN user_lesson_progress ON user_lesson_progress.id = ai_learning_test_ids.lesson_progress_id
JOIN user_project_progress ON user_project_progress.id = ai_learning_test_ids.project_progress_id;

-- READ: AI interaction history in order.
SELECT
    ai_interaction_messages.role,
    ai_interaction_messages.content,
    ai_interaction_messages.model_name,
    ai_interaction_messages.metadata
FROM ai_learning_test_ids
JOIN ai_interaction_messages
    ON ai_interaction_messages.session_id = ai_learning_test_ids.ai_session_id
ORDER BY ai_interaction_messages.created_at, ai_interaction_messages.id;

-- READ: generated roadmap payload.
SELECT
    roadmap_generations.user_level,
    roadmap_generations.goal,
    roadmap_generations.title,
    roadmap_generations.summary,
    roadmap_generations.topics,
    roadmap_generations.timeline,
    roadmap_generations.suggested_projects
FROM ai_learning_test_ids
JOIN roadmap_generations
    ON roadmap_generations.id = ai_learning_test_ids.roadmap_generation_id;

-- DELETE: demonstrate cleanup order without persisting it.
DELETE FROM ai_interaction_messages
WHERE session_id = (SELECT ai_session_id FROM ai_learning_test_ids);

DELETE FROM ai_interaction_sessions
WHERE id = (SELECT ai_session_id FROM ai_learning_test_ids);

DELETE FROM user_project_progress
WHERE id = (SELECT project_progress_id FROM ai_learning_test_ids);

DELETE FROM user_lesson_progress
WHERE id = (SELECT lesson_progress_id FROM ai_learning_test_ids);

DELETE FROM projects
WHERE id = (SELECT project_id FROM ai_learning_test_ids);

DELETE FROM roadmap_generations
WHERE id = (SELECT roadmap_generation_id FROM ai_learning_test_ids);

DELETE FROM users
WHERE id = (SELECT user_id FROM ai_learning_test_ids);

-- Confirm deletes happened inside the transaction.
SELECT
    (SELECT count(*) FROM users WHERE id = ai_learning_test_ids.user_id) AS test_users_remaining,
    (SELECT count(*) FROM ai_interaction_sessions WHERE id = ai_learning_test_ids.ai_session_id) AS test_ai_sessions_remaining
FROM ai_learning_test_ids;

-- Keep the database unchanged.
ROLLBACK;
