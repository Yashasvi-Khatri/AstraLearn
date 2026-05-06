# AI Learning Platform

Full-stack starter for an AI learning platform with:

- Frontend: Next.js, React, Tailwind CSS
- Backend: Python FastAPI
- Database: PostgreSQL
- API connection from frontend to backend

## Folder Structure

```text
.
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── config.py
│   │   ├── database.py
│   │   └── main.py
│   ├── .env.example
│   └── requirements.txt
├── frontend/
│   ├── app/
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── .env.local.example
│   ├── next-env.d.ts
│   ├── next.config.mjs
│   ├── package.json
│   ├── postcss.config.mjs
│   ├── tailwind.config.ts
│   └── tsconfig.json
├── docker-compose.yml
└── README.md
```

## Setup Commands

## Secrets

Do not commit real secrets. Keep local values in ignored files such as:

- `backend/.env`
- `frontend/.env.local`

Use the checked-in example files as templates only.

### 1. Start PostgreSQL

```bash
docker compose up -d postgres
```

Postgres runs at `localhost:5432`.

### 2. Run the Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env and set OPENAI_API_KEY before using the AI Tutor.
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Backend health route:

```bash
curl http://localhost:8000/api/health
```

API test route:

```bash
curl http://localhost:8000/api/test
```

AI Tutor route:

```bash
curl -X POST http://localhost:8000/api/tutor/chat \
  -H "Content-Type: application/json" \
  -d '{"message":"What is MCP?"}'
```

Roadmap generator route:

```bash
curl -X POST http://localhost:8000/api/roadmaps/generate \
  -H "Content-Type: application/json" \
  -d '{"level":"beginner","goal":"project"}'
```

Apply the Step 5 database migration before using the roadmap generator:

```bash
psql "$DATABASE_URL" -f database/migrations/001_add_generated_roadmap_payloads.sql
```

### 3. Run the Frontend

Open a second terminal:

```bash
cd frontend
npm install
cp .env.local.example .env.local
npm run dev
```

Use Node.js `20.9.0` or newer. Node.js 22 LTS is recommended.

Frontend runs at:

```text
http://localhost:3000
```

The homepage calls the FastAPI `/api/test` route and displays the response.

## Optional: Run Everything With Docker Compose

You can also let Compose install and run the app dependencies inside containers:

```bash
docker compose up --build
```

Services:

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:8000`
- PostgreSQL: `localhost:5432`
