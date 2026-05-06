"use client";

import {
  Bot,
  BookOpen,
  CheckCircle2,
  Circle,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  Map,
  MessageSquareText,
  PlayCircle,
  Route,
  Search,
  Sparkles,
} from "lucide-react";
import { useEffect, useState } from "react";

type ApiTestResponse = {
  message: string;
  platform: string;
};

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

type TutorChatResponse = {
  session_id: string;
  reply: string;
  messages: ChatMessage[];
};

type RoadmapLevel = "beginner" | "intermediate";
type RoadmapGoal = "job" | "project" | "learning";

type GeneratedRoadmap = {
  title: string;
  summary: string;
  topics: {
    title: string;
    description: string;
    outcome: string;
  }[];
  timeline: {
    phase: string;
    focus: string;
    duration: string;
    deliverable: string;
  }[];
  suggested_projects: {
    title: string;
    description: string;
    difficulty: RoadmapLevel;
  }[];
};

type RoadmapGenerateResponse = {
  generation_id: string;
  roadmap_id: string | null;
  roadmap: GeneratedRoadmap;
};

const navItems = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Learn", icon: BookOpen },
  { label: "Roadmap", icon: Map },
  { label: "Projects", icon: FolderKanban },
  { label: "AI Tutor", icon: Bot },
];

const modules = [
  { title: "Prompt Systems", progress: 78, time: "24 min" },
  { title: "Vector Search", progress: 42, time: "38 min" },
  { title: "Evaluation Loops", progress: 18, time: "31 min" },
];

const roadmapSteps = [
  { title: "AI foundations", status: "complete" },
  { title: "RAG architecture", status: "active" },
  { title: "Agent workflows", status: "next" },
  { title: "Production safety", status: "next" },
];

const projects = [
  { title: "Course recommender", state: "In review", score: "86%" },
  { title: "Tutor chat memory", state: "Build", score: "62%" },
  { title: "Skill assessment bot", state: "Queued", score: "0%" },
];

export default function Home() {
  const [apiStatus, setApiStatus] = useState<ApiTestResponse | null>(null);
  const [chatInput, setChatInput] = useState("");
  const [chatSessionId, setChatSessionId] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content:
        "Ask me about AI agents, workflows, MCP, or skills. I will keep the answer practical and tied to your learning path.",
    },
  ]);
  const [isTutorLoading, setIsTutorLoading] = useState(false);
  const [tutorError, setTutorError] = useState<string | null>(null);
  const [roadmapLevel, setRoadmapLevel] = useState<RoadmapLevel>("beginner");
  const [roadmapGoal, setRoadmapGoal] = useState<RoadmapGoal>("project");
  const [generatedRoadmap, setGeneratedRoadmap] =
    useState<RoadmapGenerateResponse | null>(null);
  const [isRoadmapLoading, setIsRoadmapLoading] = useState(false);
  const [roadmapError, setRoadmapError] = useState<string | null>(null);

  useEffect(() => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

    async function testApiConnection() {
      try {
        const response = await fetch(`${apiUrl}/api/test`);

        if (!response.ok) {
          return;
        }

        setApiStatus(await response.json());
      } catch {
        setApiStatus(null);
      }
    }

    testApiConnection();
  }, []);

  async function sendTutorMessage(messageOverride?: string) {
    const message = (messageOverride ?? chatInput).trim();

    if (!message || isTutorLoading) {
      return;
    }

    const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
    const userMessage: ChatMessage = { role: "user", content: message };

    setChatInput("");
    setTutorError(null);
    setIsTutorLoading(true);
    setChatMessages((currentMessages) => [...currentMessages, userMessage]);

    try {
      const response = await fetch(`${apiUrl}/api/tutor/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message,
          session_id: chatSessionId,
        }),
      });

      if (!response.ok) {
        const errorBody = await response.json().catch(() => null);
        throw new Error(errorBody?.detail ?? "The AI tutor could not respond.");
      }

      const data = (await response.json()) as TutorChatResponse;

      setChatSessionId(data.session_id);
      setChatMessages(data.messages);
    } catch (error) {
      setTutorError(
        error instanceof Error
          ? error.message
          : "The AI tutor could not respond.",
      );
    } finally {
      setIsTutorLoading(false);
    }
  }

  async function generateRoadmap() {
    if (isRoadmapLoading) {
      return;
    }

    const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

    setRoadmapError(null);
    setIsRoadmapLoading(true);

    try {
      const response = await fetch(`${apiUrl}/api/roadmaps/generate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          level: roadmapLevel,
          goal: roadmapGoal,
        }),
      });

      if (!response.ok) {
        const errorBody = await response.json().catch(() => null);
        throw new Error(errorBody?.detail ?? "The roadmap could not be generated.");
      }

      setGeneratedRoadmap((await response.json()) as RoadmapGenerateResponse);
    } catch (error) {
      setRoadmapError(
        error instanceof Error
          ? error.message
          : "The roadmap could not be generated.",
      );
    } finally {
      setIsRoadmapLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f6f7f9] text-slate-950">
      <div className="flex min-h-screen">
        <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white px-4 py-5 lg:block">
          <div className="flex items-center gap-3 px-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-950 text-white">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-950">AstraLearn</p>
              <p className="text-xs text-slate-500">AI learning studio</p>
            </div>
          </div>

          <nav className="mt-8 space-y-1">
            {navItems.map((item, index) => {
              const Icon = item.icon;

              return (
                <a
                  className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                    index === 0
                      ? "bg-slate-950 text-white"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
                  }`}
                  href={`#${item.label.toLowerCase().replace(" ", "-")}`}
                  key={item.label}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="mt-8 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-950">
              <Bot className="h-4 w-4" aria-hidden="true" />
              Tutor status
            </div>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              {apiStatus
                ? "Backend connected and ready for AI learning flows."
                : "Start FastAPI to enable live tutor responses."}
            </p>
          </div>
        </aside>

        <section className="min-w-0 flex-1">
          <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 px-4 py-4 backdrop-blur md:px-8">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
              <div>
                <div className="flex items-center gap-3 lg:hidden">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-950 text-white">
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <p className="font-semibold text-slate-950">AstraLearn</p>
                </div>
                <h1 className="mt-4 text-2xl font-semibold text-slate-950 lg:mt-0">
                  Learning Dashboard
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  Your adaptive path, projects, and AI tutor in one focused workspace.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <label className="flex h-10 min-w-0 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 sm:w-72">
                  <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                  <input
                    className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400"
                    placeholder="Search lessons, projects"
                    type="search"
                  />
                </label>
                <div className="flex h-10 w-fit items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      apiStatus ? "bg-emerald-500" : "bg-amber-500"
                    }`}
                  />
                  {apiStatus ? "API connected" : "API waiting"}
                </div>
              </div>
            </div>
          </header>

          <div className="border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
            <nav className="flex gap-2 overflow-x-auto">
              {navItems.slice(1).map((item) => {
                const Icon = item.icon;

                return (
                  <a
                    className="flex h-10 shrink-0 items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-700"
                    href={`#${item.label.toLowerCase().replace(" ", "-")}`}
                    key={item.label}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {item.label}
                  </a>
                );
              })}
            </nav>
          </div>

          <div className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-6 md:px-8">
            <section
              className="grid gap-4 lg:grid-cols-[1.4fr_0.8fr]"
              id="dashboard"
            >
              <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-emerald-700">
                      Today&apos;s focus
                    </p>
                    <h2 className="mt-2 text-2xl font-semibold text-slate-950">
                      Build a retrieval-aware AI tutor
                    </h2>
                    <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">
                      Continue your RAG track with one lesson, one checkpoint, and a
                      short project task selected from your goal profile.
                    </p>
                  </div>
                  <button className="inline-flex h-10 w-fit items-center gap-2 rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white">
                    <PlayCircle className="h-4 w-4" aria-hidden="true" />
                    Resume
                  </button>
                </div>

                <div className="mt-6 grid gap-6 border-t border-slate-200 pt-5 sm:grid-cols-3">
                  {[
                    ["Level", "Intermediate"],
                    ["Weekly pace", "5.2 hrs"],
                    ["Goal match", "92%"],
                  ].map(([label, value]) => (
                    <div
                      className="min-w-0"
                      key={label}
                    >
                      <p className="text-xs font-medium text-slate-500">{label}</p>
                      <p className="mt-2 text-xl font-semibold text-slate-950">
                        {value}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-950 p-5 text-white shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-300">AI insight</p>
                    <h2 className="mt-2 text-xl font-semibold">
                      You learn fastest with project-first lessons.
                    </h2>
                  </div>
                  <GraduationCap className="h-6 w-6 text-emerald-300" aria-hidden="true" />
                </div>
                <p className="mt-5 text-sm leading-6 text-slate-300">
                  The tutor will prioritize examples, checkpoints, and implementation
                  tasks before longer reading blocks.
                </p>
              </div>
            </section>

            <section className="grid gap-6 xl:grid-cols-[1fr_1fr]" id="learn">
              <div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-500">Learn</p>
                    <h2 className="mt-1 text-xl font-semibold text-slate-950">
                      Active modules
                    </h2>
                  </div>
                  <BookOpen className="h-5 w-5 text-slate-400" aria-hidden="true" />
                </div>

                <div className="mt-5 space-y-4">
                  {modules.map((module) => (
                    <div
                      className="rounded-lg border border-slate-200 p-4"
                      key={module.title}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-medium text-slate-950">{module.title}</p>
                        <p className="shrink-0 text-sm text-slate-500">
                          {module.time}
                        </p>
                      </div>
                      <div className="mt-4 h-2 rounded-full bg-slate-100">
                        <div
                          className="h-2 rounded-full bg-emerald-500"
                          style={{ width: `${module.progress}%` }}
                        />
                      </div>
                      <p className="mt-2 text-sm text-slate-500">
                        {module.progress}% complete
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div id="roadmap">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-500">Roadmap</p>
                    <h2 className="mt-1 text-xl font-semibold text-slate-950">
                      Skill path
                    </h2>
                  </div>
                  <Map className="h-5 w-5 text-slate-400" aria-hidden="true" />
                </div>

                <div className="mt-5 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-950">
                        Personalized generator
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        Generate topics, timeline, and projects with AI.
                      </p>
                    </div>
                    <Route className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <label className="grid gap-2 text-sm font-medium text-slate-700">
                      Level
                      <select
                        className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none"
                        onChange={(event) =>
                          setRoadmapLevel(event.target.value as RoadmapLevel)
                        }
                        value={roadmapLevel}
                      >
                        <option value="beginner">Beginner</option>
                        <option value="intermediate">Intermediate</option>
                      </select>
                    </label>
                    <label className="grid gap-2 text-sm font-medium text-slate-700">
                      Goal
                      <select
                        className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none"
                        onChange={(event) =>
                          setRoadmapGoal(event.target.value as RoadmapGoal)
                        }
                        value={roadmapGoal}
                      >
                        <option value="job">Job</option>
                        <option value="project">Project</option>
                        <option value="learning">Learning</option>
                      </select>
                    </label>
                  </div>

                  <button
                    className="mt-4 inline-flex h-10 w-fit items-center gap-2 rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300"
                    disabled={isRoadmapLoading}
                    onClick={generateRoadmap}
                    type="button"
                  >
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    {isRoadmapLoading ? "Generating" : "Generate roadmap"}
                  </button>

                  {roadmapError ? (
                    <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                      {roadmapError}
                    </p>
                  ) : null}
                </div>

                {generatedRoadmap ? (
                  <div className="mt-5 space-y-4">
                    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                      <p className="text-sm font-semibold text-emerald-700">
                        Saved roadmap
                      </p>
                      <h3 className="mt-2 text-lg font-semibold text-slate-950">
                        {generatedRoadmap.roadmap.title}
                      </h3>
                      <p className="mt-2 text-sm leading-6 text-slate-600">
                        {generatedRoadmap.roadmap.summary}
                      </p>
                    </div>

                    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                      <p className="text-sm font-semibold text-slate-950">Topics</p>
                      <div className="mt-3 space-y-3">
                        {generatedRoadmap.roadmap.topics.map((topic) => (
                          <div className="border-t border-slate-100 pt-3" key={topic.title}>
                            <p className="font-medium text-slate-950">{topic.title}</p>
                            <p className="mt-1 text-sm leading-6 text-slate-600">
                              {topic.description}
                            </p>
                            <p className="mt-1 text-sm text-slate-500">
                              Outcome: {topic.outcome}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                      <p className="text-sm font-semibold text-slate-950">Timeline</p>
                      <div className="mt-3 space-y-3">
                        {generatedRoadmap.roadmap.timeline.map((item) => (
                          <div className="border-t border-slate-100 pt-3" key={item.phase}>
                            <div className="flex items-center justify-between gap-3">
                              <p className="font-medium text-slate-950">{item.phase}</p>
                              <p className="shrink-0 text-sm text-slate-500">
                                {item.duration}
                              </p>
                            </div>
                            <p className="mt-1 text-sm text-slate-600">{item.focus}</p>
                            <p className="mt-1 text-sm text-slate-500">
                              Deliverable: {item.deliverable}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                      <p className="text-sm font-semibold text-slate-950">
                        Suggested projects
                      </p>
                      <div className="mt-3 space-y-3">
                        {generatedRoadmap.roadmap.suggested_projects.map((project) => (
                          <div className="border-t border-slate-100 pt-3" key={project.title}>
                            <div className="flex items-center justify-between gap-3">
                              <p className="font-medium text-slate-950">{project.title}</p>
                              <p className="shrink-0 text-sm capitalize text-slate-500">
                                {project.difficulty}
                              </p>
                            </div>
                            <p className="mt-1 text-sm leading-6 text-slate-600">
                              {project.description}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : null}

                <div className="mt-5 space-y-3">
                  {roadmapSteps.map((step) => (
                    <div
                      className="flex items-center gap-3 rounded-lg border border-slate-200 p-4"
                      key={step.title}
                    >
                      {step.status === "complete" ? (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
                      ) : (
                        <Circle
                          className={`h-5 w-5 shrink-0 ${
                            step.status === "active"
                              ? "fill-slate-950 text-slate-950"
                              : "text-slate-300"
                          }`}
                          aria-hidden="true"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-slate-950">{step.title}</p>
                        <p className="mt-1 text-sm capitalize text-slate-500">
                          {step.status}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section className="grid gap-6 xl:grid-cols-[1fr_1fr]" id="projects">
              <div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-500">Projects</p>
                    <h2 className="mt-1 text-xl font-semibold text-slate-950">
                      Applied work
                    </h2>
                  </div>
                  <FolderKanban className="h-5 w-5 text-slate-400" aria-hidden="true" />
                </div>

                <div className="mt-5 overflow-hidden rounded-lg border border-slate-200">
                  {projects.map((project, index) => (
                    <div
                      className={`grid grid-cols-[1fr_auto] gap-4 p-4 ${
                        index !== projects.length - 1 ? "border-b border-slate-200" : ""
                      }`}
                      key={project.title}
                    >
                      <div>
                        <p className="font-medium text-slate-950">{project.title}</p>
                        <p className="mt-1 text-sm text-slate-500">{project.state}</p>
                      </div>
                      <p className="text-sm font-semibold text-slate-700">
                        {project.score}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm" id="ai-tutor">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-500">AI Tutor</p>
                    <h2 className="mt-1 text-xl font-semibold text-slate-950">
                      Context-aware help
                    </h2>
                  </div>
                  <MessageSquareText className="h-5 w-5 text-slate-400" aria-hidden="true" />
                </div>

                <div className="mt-5 flex flex-wrap gap-2">
                  {[
                    "Explain AI agents",
                    "Design a workflow",
                    "What is MCP?",
                    "How do skills work?",
                  ].map((prompt) => (
                    <button
                      className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                      disabled={isTutorLoading}
                      key={prompt}
                      onClick={() => sendTutorMessage(prompt)}
                      type="button"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>

                <div className="mt-5 h-80 space-y-3 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-3">
                  {chatMessages.map((message, index) => (
                    <div
                      className={`flex ${
                        message.role === "user" ? "justify-end" : "justify-start"
                      }`}
                      key={`${message.role}-${index}`}
                    >
                      <div
                        className={`max-w-[88%] rounded-lg p-3 text-sm leading-6 ${
                          message.role === "user"
                            ? "bg-slate-950 text-white"
                            : "border border-slate-200 bg-white text-slate-700"
                        }`}
                      >
                        {message.content}
                      </div>
                    </div>
                  ))}
                  {isTutorLoading ? (
                    <div className="flex justify-start">
                      <div className="rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-500">
                        Thinking through the next useful step...
                      </div>
                    </div>
                  ) : null}
                </div>

                {tutorError ? (
                  <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                    {tutorError}
                  </p>
                ) : null}

                <form
                  className="mt-4 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    sendTutorMessage();
                  }}
                >
                  <input
                    className="min-w-0 flex-1 bg-transparent px-2 text-sm outline-none placeholder:text-slate-400"
                    disabled={isTutorLoading}
                    onChange={(event) => setChatInput(event.target.value)}
                    placeholder="Ask for a hint, explanation, or review"
                    value={chatInput}
                  />
                  <button
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-950 text-white disabled:cursor-not-allowed disabled:bg-slate-300"
                    disabled={isTutorLoading || !chatInput.trim()}
                    aria-label="Send message"
                    type="submit"
                  >
                    <Bot className="h-4 w-4" aria-hidden="true" />
                  </button>
                </form>
              </div>
            </section>
          </div>
        </section>
      </div>
    </main>
  );
}
