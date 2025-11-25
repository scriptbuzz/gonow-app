<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# GoNow — Delivery Planner (Vite + React)

A small single-page delivery planner demo built with Vite + React (TypeScript). The app uses in-memory mock data to simulate users, customers, and delivery tasks and includes a lightweight AI integration for task description generation.

Core ideas:
- In-memory app state lives in `App.tsx` (users, categories, todos).
- Role-driven UI and permissions: `Role` values (Manager / Employee / Viewer) control what users can edit.
 - AI integration point: `services/aiService.ts` wraps the chosen AI SDK for task text generation.

## Quick Start (local)

Prerequisites: Node.js (recommended 16+)

1. Install dependencies:

```cmd
npm install
```

2. Create a `.env.local` in the project root and add your AI provider key (optional for AI features).

```text
# Add your AI provider key here. See `vite.config.ts` for the exact env var name expected by the project.
# Example (your env var name may differ):
# API_KEY=your_key_here
```

3. Start the dev server:

```cmd
npm run dev
```

The app defaults to port `3000` (see `vite.config.ts`). Open http://localhost:3000

## Project structure (important files)

- `index.tsx` / `App.tsx` — application entry and main controller (in-memory state, views, modals).
- `types.ts` — canonical domain types (User, Todo, TaskCategory, Status, Role, ViewMode).
- `components/TaskModal.tsx` — Create/Edit task form and permissions logic; shows how AI suggestions are appended to the description.
- `components/CalendarView.tsx` — Month/Week/Day renderers; uses `date-fns` for date math.
- `services/aiService.ts` — AI helper using `@google/genai` (look here before changing prompts or models).
- `vite.config.ts` — maps an environment variable from `.env.local` into `process.env.API_KEY` for runtime usage; check `vite.config.ts` to see the exact env var expected locally.

## Conventions & developer notes

- In-memory data: There is no backend. If you add persistence, keep component callback signatures (`onSave(task)`, `onDelete(id)`) compatible.
- Types-first: Add fields to `types.ts` first, then update mock data in `App.tsx` and any UI that consumes the field.
- Dates: `Todo.dueDate` is a `Date` object in-memory. `date-fns` functions throughout expect Date objects (not ISO strings).
- Dynamic Tailwind-like classes: Components use dynamic color class names such as `bg-${color}-500`. If you change colors, be cautious about CSS purging (if you later add a Tailwind build step).
- Permissions: See `TaskModal.tsx` for concrete derived permissions: `isManager`, `isViewer`, `isAssignee`, `canEditDetails`, `canEditStatus`, `canSave`.

## AI integration

- Location: `services/aiService.ts` — single place to change prompts or model names. This module wraps the chosen AI SDK and surfaces a `generateTaskDetails(title)` helper used by the UI.
- Behavior: `generateTaskDetails(title)` returns plain text (bullet points) and is appended to the description textarea in `TaskModal`.
- Env variable: The project maps an environment variable into `process.env.API_KEY` for runtime use — check `vite.config.ts` to see which env var name is expected locally. Add `.env.local` for local development.

## Extending the app

- Add a domain field:
  1. Update `types.ts`.
  2. Update `App.tsx` mock initializers (`INITIAL_USERS`, `INITIAL_CATEGORIES`, or generator functions).
  3. Update any components that render or edit the new field (follow `TaskModal` state patterns and `onSave` callbacks).

- Add a backend:
  - Add `services/api.ts` and replace in-memory CRUD calls with async requests. Keep the same component callback shapes to minimize UI churn.

## Troubleshooting

-- If AI calls fail, ensure the configured AI provider env var is set in `.env.local` (see `vite.config.ts`) and restart the dev server.
- If components show strange styles, check the dynamic color usage — missing colors can cause invalid class names.

## Where to ask

- If you need persistent storage, ask whether to scaffold a minimal JSON server or wire to a real API.
-- If you want richer AI results (markdown, longer output, different model), ask before editing `services/aiService.ts`.

---
If you'd like, I can also add a short development checklist (types → mocks → UI) to the repo or create an `AGENT.md` with examples for common tasks. Tell me which you'd prefer.

<div align="center">
