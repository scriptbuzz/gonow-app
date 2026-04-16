# GoNow — Logistics Planner

![React](https://img.shields.io/badge/React_19-20232A?style=flat&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat&logo=vite&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat&logo=tailwindcss&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-DD2C00?style=flat&logo=firebase&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js_22-339933?style=flat&logo=nodedotjs&logoColor=white)
![Google Maps](https://img.shields.io/badge/Google_Maps-4285F4?style=flat&logo=googlemaps&logoColor=white)
![Leaflet](https://img.shields.io/badge/Leaflet-199900?style=flat&logo=leaflet&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=flat&logo=vitest&logoColor=white)
![Cypress](https://img.shields.io/badge/Cypress-69D3A7?style=flat&logo=cypress&logoColor=white)
![Google Gemini](https://img.shields.io/badge/Google_Gemini-8E75B2?style=flat&logo=googlegemini&logoColor=white)
![Claude](https://img.shields.io/badge/Claude_Code-D97757?style=flat&logo=anthropic&logoColor=white)

[![Website](https://img.shields.io/badge/Website-gonow--systems.com-0A0A0A?style=flat&logo=googlechrome&logoColor=white)](https://gonow-systems.com)
[![License](https://img.shields.io/badge/License-MIT-green?style=flat)](LICENSE)

A cloud-based delivery management platform for logistics teams. Plan routes, assign drivers, capture photo proofs of delivery, manage inventory, and track performance — all in one place.

Built with React 19, TypeScript, and Firebase. Fully AI-native — conceived, architected, and developed using **Claude Code** and **Google Gemini** by [Michael Bitar](https://artiportal.com) at [ArtiPortal.com](https://artiportal.com).

---

## Demo

[![Watch the demo](https://img.shields.io/badge/YouTube-Demo_Video-FF0000?style=flat&logo=youtube&logoColor=white)](https://youtu.be/O0Ba7kIfhbo?si=PSJRKqyo7kuB5VzV)

---

## Features

- **Route Planning** — Create and optimise delivery routes with Google Maps or local fallback algorithm
- **Delivery Calendar** — Month, Week, and Day views with route status tracking
- **Photo Proof of Delivery** — Enforced limits (3 photos/stop), auto-watermarked, Hive-style storage
- **Warehouse & Picking** — Picking manifests, loading plans, and inventory status
- **Fleet Management** — Vehicle registry with full maintenance history tracking
- **Analytics & Reporting** — Delivery performance, employee metrics, customer volume — export to PDF/Excel
- **Team Management** — Role-based access (Administrator, Manager, Employee, Viewer)
- **Multi-language** — Full English and Arabic support with RTL layout
- **Audit & Security** — Login history, issue reporting, enterprise-grade RBAC via Firestore rules

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Styling | Tailwind CSS, Framer Motion |
| Maps | Leaflet + react-leaflet, Google Maps Directions API |
| Charts | Recharts |
| Icons | Lucide React |
| i18n | i18next, react-i18next (English + Arabic) |
| Export | jsPDF, html2canvas, jszip |
| Backend | Firebase — Auth, Firestore, Storage, Cloud Functions |
| AI | Google Gemini SDK, Vercel AI SDK |
| Testing | Vitest, Testing Library, Cypress |
| Build | Vite, tsx, cross-env |

---

## Quick Start

See [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) for the full setup guide — Firebase project creation, environment config, first admin user, and troubleshooting.

```bash
git clone https://github.com/scriptbuzz/gonow-app.git
cd gonow-app
npm install
cp .env.example .env   # fill in your Firebase credentials
npm run dev            # http://localhost:3000
```

---

## Documentation

| Document | Description |
|---|---|
| [docs/PRD.md](./docs/PRD.md) | Product requirements — features, roles, user flows |
| [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) | Technical architecture — stack, services, security model, deploy pipeline |
| [docs/DATA_MODEL.md](./docs/DATA_MODEL.md) | Firestore schema — collections, fields, relationships, indexes |
| [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) | End-to-end deployment — Firebase setup, environment config, first admin |
| [docs/DEVELOPMENT.md](./docs/DEVELOPMENT.md) | Developer guide — conventions, testing, adding modules |
| [docs/ROADMAP.md](./docs/ROADMAP.md) | Tech debt and planned improvements |
| [docs/UI_FLOW.md](./docs/UI_FLOW.md) | Auth and navigation flow diagrams |
| [docs/DATA_SEEDING_RULES.md](./docs/DATA_SEEDING_RULES.md) | Demo data seeding logic and configuration |
