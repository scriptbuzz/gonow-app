<!-- Copilot / AI agent instructions for GoNow project -->
# GoNow — Copilot Instructions

Purpose: help AI coding agents be immediately productive in this repo by surfacing architecture, conventions, and concrete examples.

- Project type: Vite + React (TypeScript) SPA. Run with `npm install` then `npm run dev` (port 3000).
- Source entry: `index.tsx` / `App.tsx` (root UI + application state). UI uses Tailwind-like utility classes.

Key files & patterns
- `App.tsx` — single-page app controller: contains mock datasets (`INITIAL_USERS`, `INITIAL_CATEGORIES`, `INITIAL_TODOS`) and all client-side CRUD behavior. Most global state is in `App.tsx` via `useState` and passed to components as props.
- `types.ts` — canonical domain types (User, Todo, TaskCategory, Status, Role, ViewMode). Always import/update types here when adding domain fields.
- `components/` — visual pieces. Notable components:
  - `TaskModal.tsx` — Task create/edit UI and permissions logic (Manager vs Employee vs Viewer). Also shows AI-assisted generation integration via `generateTaskDetails`.
  - `CalendarView.tsx` — month/week/day renderers. Uses `date-fns` heavily for date math.
  - `UserManagement.tsx`, `CategoryManagement.tsx`, `UserModal.tsx` — patterns for CRUD via parent callbacks.
 - `services/aiService.ts` — AI integration wrapper. Uses `@google/genai` (or the chosen AI SDK) and expects an API key in `process.env.API_KEY`. Example prompt used when generating task descriptions is embedded here — preserve intent when editing.
-- `vite.config.ts` — maps an environment variable from `.env.local` into `process.env.API_KEY` via `define`. Check `vite.config.ts` to see which env var the project reads locally.

Runtime & env
- Local run: `npm install` then `npm run dev` (Vite). Build: `npm run build`. Preview: `npm run preview`.
-- Env: add your AI provider key to `.env.local`. Vite maps an env var into `process.env.API_KEY` for runtime — check `vite.config.ts` for the exact env var name expected locally.

Conventions and gotchas
- In-memory state: there is no backend. Data lives in `App.tsx` (mock users, categories, todos). Changes should respect that pattern unless adding an API layer.
- Role-based permissions: editing and UI behaviors are driven by `Role` values in `types.ts`. See `TaskModal.tsx` for concrete logic (variables `isManager`, `isViewer`, `isAssignee`, and derived `canEditDetails`, `canEditStatus`, `canSave`). Follow the same pattern for new forms.
 - AI usage: the single integration point is `services/aiService.ts`. Keep prompts explicit and user-facing text plain (this project appends AI suggestions into the description textarea). Example call:

  generateTaskDetails(title) → calls the project's AI helper and returns plain text bullet list (no markdown). The model name or SDK configuration is set inside `services/aiService.ts`.

- Types-first changes: update `types.ts` then propagate to components. Many components assume specific fields (e.g., `Todo.destinations`, `TaskCategory.color`).
- Dynamic Tailwind colors: components build class names like `bg-${color}-500`. If you modify or add colors, ensure Tailwind (if used during production) is configured to keep these classes (dynamic class names can be purged). If not using Tailwind build step currently, be conservative when changing color naming.
- Date handling: `date-fns` is used everywhere; keep date objects in `Todo.dueDate` as `Date` (not ISO string) when in-memory. Several components call `format(todo.dueDate, ...)` and `isSameDay`.

Editing & extending
- Add a new domain field: update `types.ts`, then update `App.tsx` mock-data initializer, then update any component that renders/edits the field (follow TaskModal patterns for form state + `onSave` callback).
- Add backend integration: create a `services/api.ts` and replace in-memory CRUD in `App.tsx` with async calls. Keep the same callback signatures used by components (e.g., `onSave(task)` accepts either partial or full `Todo`).

Tests & CI
- No tests or CI config detected. If adding tests, prefer small unit tests around pure functions (date helpers, prompt builders). Keep UI tests minimal until a backend is introduced.

Quick pointers (copyable)
-- Run locally:
  - `npm install`
  - create `.env.local` with your AI provider key (see `vite.config.ts` for env var name)
  - `npm run dev` (open http://localhost:3000)
 - AI prompt example (from `services/aiService.ts`):
  - "You are an efficient project manager. Write a concise, professional description for a task titled \"${title}\". Include a brief objective and a bulleted list of 3-4 key deliverables or steps. Keep the tone professional and encouraging. Do not use markdown formatting like bolding or headers, just plain text with bullet points using dashes (-)."

When to ask the repo owner
 - If you need a backend contract (API shape) or persistent storage, ask whether to implement a lightweight JSON server or wire to a real backend.
 - Clarify desired AI behavior (e.g., different model, longer responses, or markdown output) before touching `services/aiService.ts`.

If anything here is unclear or you want the instructions expanded (examples for new component scaffolding, or a small API scaffold), tell me which section to expand.
