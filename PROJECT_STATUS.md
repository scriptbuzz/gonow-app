# GoNow App - **Current Version:** v0.1.740
**Last Updated:** 2026-01-07
**Status:** Active Development
**Recent Changes:**
- Optimized "Storage Analyzer" with server-side Cloud Function.
- Added Firestore size estimation logic.
- UI improvements for System Settings.
- **Design Standard**: UI/UX Standards & Guidelines (v0.1.731)

### 1. Design System & Tokens
*   **Brand Identity**: Use semantic `brand` tokens for all primary UI elements.
    *   `bg-brand` / `text-brand`: Primary action color (Indigo-600 baseline).
    *   `hover:bg-brand-hover`: Darker shade for interaction.
    *   `focus:ring-brand/20` / `focus:border-brand-hover`: Standardized focus states.
*   **Logistics Command Center**: Real-time operational hub (Default Landing Page).
    *   **Live KPIs**: Scheduled Routes, Completion %, Active Drivers, and System Health.
    *   **Interactive Analytics**: Weekly Throughput (7D volume), Today's Pulse (Live Split), and Recent Activity feed.
    *   **Auto-Refresh**: Self-updating data every 5 minutes for real-time monitoring.
    *   **Performance**: Optimized load times using 7-day rolling window and lightweight data queries.
    *   **Smart Navigation**: Direct shortcuts to "Full Team View" and "Report History".
*   **Route Optimization**: 
    *   **Optimize Route**: State-aware optimization (Amber -> Green).
    *   **Comparison View**: Original vs. Optimized distance and total savings.
    *   **Algorithms**: Google Directions API vs. Local 2-Opt logic with map badges.
*   **Mobile Responsiveness**: Fallback to Day View on mobile; optimized touch targets (44x44px).
*   **Responsive Typography**: Font sizes `text-xl`, `text-2xl`, `text-3xl`, and `text-4xl` are automatically scaled using CSS variables. Always use these instead of hardcoded sizes for headings.
*   **Semantic Classes**:
    *   `.display-title`: For main application titles (Login, About).
    *   `.section-title`: For page and section headers.
    *   `.stat-value`: For large numerical displays and dashboard KPIs.
*   **Global Layout**: Every main page wrapper MUST use the `.page-container` class. It manages `max-width` and responsive padding (`p-section`) automatically.

### 2. Mobile Responsiveness
*   **Grid Layouts**: All main dashboard views (Team, Customers, Reporting) MUST use responsive grid layouts (`grid-cols-1` on mobile, `md:grid-cols-2+` on desktop).
*   **Touch Targets**: Minimum touch target size: **44x44px**. 
*   **Text Wrapping**: Use `min-w-0` and `truncate` in flex containers to prevent overflow. Avoid `whitespace-nowrap` on dynamic labels.
*   **Spacing**: Use the `p-section` utility (mapped to `--spacing-section`) for consistent vertical and horizontal padding around main content blocks.

### 3. Navigation & Actions
*   **Card-Based Dashboard**: For modules with multiple items (Reporting, App Status), use card-based navigation patterns.
*   **Action Buttons**: 
    *   Primary: `bg-brand hover:bg-brand-hover text-white`.
    *   Secondary: `border border-gray-200 bg-white text-gray-700 hover:bg-gray-50`.
*   **Icons**: Use `lucide-react` icons. Hide labels on mobile to save space if the icon is universally understood (e.g., Edit, Delete).

GoNow is a React-based task management application with Firebase backend integration. The app provides task tracking, calendar views, user management, and reporting capabilities with role-based access control.



## Tech Stack

- **Frontend Framework:** React 18+ with TypeScript
- **Version Control:** Git (GitHub)
- **Deployment:** Docker & Firebase Hosting
- **Setup Guide:** [SETUP_GUIDE.md](./SETUP_GUIDE.md) (For provisioning Mac/Windows environments)
- **Testing Guide:** [TESTING.md](./TESTING.md) (Unit & E2E Testing)
- **Build Tool:** Vite
- **Backend:** Firebase (Authentication & Firestore)
- **UI Components:** Custom React components
- **Styling:** Tailwind CSS (v3 with PostCSS)
- **Design System:** Centralized tokens in `index.css` via CSS Variables

- **State Management:** React hooks (useState, useEffect, etc.)
- **Date Handling:** `date-fns` v4+
- **Icons:** `lucide-react`
- **Charts:** `recharts`
- **Animations:** `framer-motion`
- **Localization:** `i18next` with `react-i18next`
- **PDF Generation:** `jspdf` & `html2canvas`


## Project Structure

```
GoNow/
├── components/          # React Components
│   ├── App/             # Core Layout (Sidebar, AppHeader)
│   ├── RouteEditor/     # Delivery Route Builder components
│   ├── reports/         # Analysis & Performance Reports
│   ├── app-status/      # System Monitoring components
│   ├── CalendarView.tsx # Main Routing Calendar
│   ├── WarehouseView.tsx # Picking & Loading Manifests
│   ├── Reporting.tsx    # Reports Dashboard
│   ├── Auth.tsx         # Unified Login/Signup
│   └── ...              # Focused UI components
├── services/            # Firebase & Business Logic
│   ├── firebase.ts      # Client SDK Init
│   ├── RouteService.ts  # Route CRUD & Counters
│   ├── ProductService.ts # Inventory Logic
│   └── ...              # Service Layer
├── hooks/               # Custom React Hooks
│   ├── useAppState.ts   # Global UI State
│   ├── useAuth.ts       # Authentication state
│   └── ...
├── contexts/            # React Context Providers
│   ├── AuthContext.tsx  # User Session
│   └── DataContext.tsx  # Real-time Data Sync
├── locales/             # i18n Translations (EN, AR)
├── tests/               # Vitest Unit & Cypress E2E
├── scripts/             # Data Seeding & Maintenance
├── App.tsx              # Main Router & View Orchestrator
├── types.ts             # Global TS Definitions
└── tailwind.config.js   # Design Token Configuration

```
