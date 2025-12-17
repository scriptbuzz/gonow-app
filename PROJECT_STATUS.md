# GoNow App - Project Tracker

**Last Updated:** 2025-12-17 14:52 PM (Asia/Amman) | **Version:** v0.1.480

## UI/UX Standards & Guidelines

### 1. Mobile Responsiveness
*   **Grid Layouts**: All main dashboard views (Team, Customers, Reporting) MUST use responsive grid layouts that default to a single column on mobile (`grid-cols-1`) and expand to 2 or 3 columns on larger screens (`md:grid-cols-2`, `lg:grid-cols-3`).
*   **Touch Targets**: All interactive elements (buttons, inputs) must have a minimum touch target size of 44x44px to ensure usability on touch devices.
*   **Text Wrapping**: Use `min-w-0` and `truncate` on text containers within flex rows to prevent horizontal overflow. Avoid `whitespace-nowrap` on long labels unless absolutely necessary and contained within a scroll view.
*   **Action Footers**: Modal footers containing multiple actions (Save, Cancel, Delete) must use `flex-wrap` to allow buttons to stack vertically on very small screens (e.g., iPhone SE).

### 2. Navigation Patterns
*   **Card-Based Dashboard**: For modules with multiple sub-features (Reporting, App Status), use a "Dashboard" landing page with large, clickable cards.
*   **Breadcrumb Headers**: When navigating deep into a feature (e.g., Reporting > Visit Status), display a breadcrumb header (`Parent > Child`) that allows one-click navigation back to the main dashboard.
*   **Context Preservation**: On mobile, deep navigation should hide the parent dashboard to focus strictly on the content, maximizing screen real estate.

### 3. Visual Language
*   **Primary Actions**: Use the "Premium Gradient" for primary calls-to-action (Login, Create, Save): `bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800`.
*   **Typography**: Section titles should use `bold` weight (`font-bold`), while card titles or list items within dense views (like Calendar) should use `medium` or `normal` weight to reduce visual clutter.
*   **Icons**: Use `lucide-react` icons consistently. Replace text labels with icons on mobile where space is limited (e.g., Edit/Delete actions in lists), but keep text labels on desktop for clarity.

## Project Overview

**GoNow** is a React-based task management application with Firebase backend integration. The app provides task tracking, calendar views, user management, and reporting capabilities with role-based access control.



## Recent Updates (Dec 17, 2025)
- **Test Coverage Expansion**:
    - **RouteService**: Implemented comprehensive unit tests for `getNextRouteId`, `getCurrentRouteId`, and counter logic.
    - **Auth Component**: Added robust tests for Email/Phone Login, Sign Up flows, and Modal interactions.
    - **Audit**: Fixed and verified mocks for auth services.
    - **Overall**: Achieved **100% pass rate** (43 tests) across 11 test suites.
- **End-to-End (E2E) Testing Infrastructure**:
    - **Configuration**: Configured Playwright to run against `localhost:3000` with **Headed Mode** enabled by default for better visibility.
    - **Credentials**: Updated all E2E specs (`auth-flow`, `manager-role`, `route-flow`) to use the consistent test domain `@thewarehouse.com`.
    - **Docs**: Created `TESTING.md` guide covering both Vitest and Playwright workflows.
- **Data Seeding**:
    - **Update**: Updated `ensure-test-user.ts` helper script to use new `@thewarehouse.com` credentials (`manager` / `Felfel7elo`).
- **Documentation**:
    - Updated `locales/en.json` and `locales/ar.json` to include new "Quality Assurance" section and detailed "System Settings" help.
- **Security Hardening**:
    - **Firestore**: implemented schema validation and size limits on `app_status` collection to prevent spam.
    - **Audit**: Conducted security audit and resolved npm vulnerabilities.

## Recent Updates (Dec 16, 2025)
- **Native Firestore Disaster Recovery (DR)**:
    - **Cloud Functions**: Implemented a comprehensive backend suite for data safety:
        - `scheduledFirestoreExport`: Automatically backs up the entire database every 24 hours to a secure GCS bucket.
        - `manualFirestoreExport`: Allows Administrators to trigger an immediate full snapshot from the UI.
        - `getBackupList`: Fetches and displays available cloud snapshots directly in the application.
    - **UI Integration**:
        - **System Settings**: Added a "Disaster Recovery (Native)" tab under the Maintenance section.
        - **Snapshot Management**: Admins can now view a list of all native backups (timestamped) and initiate new ones with a single click.
        - **Localization**: Full English and Arabic support for all DR interfaces.
    - **Infrastructure**: Configured `firebase.json` and `functions` directory with all necessary Google Cloud dependencies (`@google-cloud/firestore-admin`, etc.).
    - **Security Note**: Enabled `roles/datastore.importExportAdmin` for the App Engine default service account to permit automated Firestore exports.


## Tech Stack

- **Frontend Framework:** React 18+ with TypeScript
- **Version Control:** Git (GitHub)
- **Deployment:** Docker & Firebase Hosting
- **Setup Guide:** [SETUP_GUIDE.md](./SETUP_GUIDE.md) (For provisioning Mac/Windows environments)
- **Testing Guide:** [TESTING.md](./TESTING.md) (Unit & E2E Testing)
- **Build Tool:** Vite
- **Backend:** Firebase (Authentication & Firestore)
- **UI Components:** Custom React components
- **Styling:** Tailwind CSS (loaded via CDN)
- **State Management:** React hooks (useState, useEffect, etc.)
- **Date Handling:** Native JavaScript Date objects

## Project Structure

```
GoNow/
├── components/
│   ├── CalendarView.tsx         # Calendar view for tasks
│   ├── CategoryManagement.tsx   # Category CRUD operations
│   ├── ConfirmationModal.tsx    # Reusable confirmation dialog
│   ├── LoginPage.tsx           # Firebase authentication UI
│   ├── Reporting.tsx           # Task reports and analytics
│   ├── TaskModal.tsx           # Task create/edit modal
│   ├── Toast.tsx               # Toast notification system
│   ├── UserManagement.tsx      # User CRUD (Admin only)
│   └── UserModal.tsx           # User create/edit modal
├── services/
│   ├── firebase.ts             # Firebase configuration & initialization
│   └── imageUtils.ts           # Image handling utilities
├── scripts/
│   └── createTestUser.js       # Firebase test user creation script
├── tests/
│   ├── e2e/                    # Playwright E2E tests
│   └── *.test.ts               # Vitest Unit tests
├── App.tsx                     # Main application component
├── index.tsx                   # Application entry point
├── types.ts                    # TypeScript type definitions
├── vite.config.ts              # Vite configuration
├── tsconfig.json               # TypeScript configuration
├── playwright.config.ts        # Playwright configuration
└── package.json                # Dependencies and scripts
```
