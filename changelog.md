# Changelog

All notable changes to the **GoNow** project will be documented in this file.

## [Unreleased] / 2025-12-13
**Current Version: v0.1.384**

### Added
- **Tests**: Comprehensive unit tests for `CameraCapture` and `imageUtils` (reached ~74% coverage).
- **Docs**: Added verified photo proofs to key features in README.

### Changed
- **UI/UX**:
    - Standardized "Premium Gradient" button styles across the app (Login, Route Modal, etc.).
    - Mobile polish: Fixed "ugly" wrapping issues, improved "About" page layout.
    - **Calendar**:
        - Fixed Month View grid heights for rigid alignment.
        - Optimized Day View for desktop (table-like column alignment).
        - Changed customer indicators to "Gray Box" style with neutral status icons.
    - **Reporting**: Unified navigation pattern (Dashboard Card -> Detail View) consistent with App Status.
- **Seeding**: Updated seeding scripts to dynamically assign "App Issues" to random team members.

### Fixed
- **Mobile Layouts**:
    - Added `flex-wrap` to global action footers (Confirmation, Input, Route modals).
    - Compacted "Report Issue" buttons (text -> icons) on mobile.
    - Stacked User Details header elements vertically on small screens.
    - Fixed "Sort/Group" controls in Customer History report.

---

## [v0.1.340] - 2025-12-12

### Changed
- **Refactoring**: Global renaming of "Tasks" to **Routes** and "Categories" to **Customers**.
    - Updated Firestore collections: `todos` -> `routes`, `categories` -> `customers`.
    - Updated storage path: `task_photos` -> `route_photos`.
- **Photo Management**:
    - **Architecture**: Migrated to Hive-style storage partitioning (`proofs/year=YYYY/month=MM/...`).
    - **Limits**: Enforced 3 photos per stop limit.
- **Customer Management**: Removed "Newest/Oldest" sort options in favor of Alphabetical.

### Fixed
- **Permissions**: Resolved "Permission Denied" for employees saving tasks by strictly preserving `dueDate` timestamps.
- **Security**: Standardized alerts to use `ConfirmationModal` instead of native browser prompts.

---

## [v0.1.327] - 2025-12-12

### Added
- **Performance**:
    - Added HTML skeleton loader for immediate visual feedback on startup.
    - Implemented `LoadingScreen` component for seamless transition during auth check.
- **Tests**: Added E2E tests for Authentication and Task/Route flows.

---

## [v0.1.310 - v0.1.325] - 2025-12-11

### Changed
- **Camera**:
    - **Zoom**: Added Pinch-to-Zoom and a software zoom slider fallback for all devices.
    - **Watermark**: Removed GPS coordinates from watermark; now uses Store Name + User Name + Time only.
    - **Layout**: Cleaned up camera footer; moved "Captured X of Y" badge to bottom to avoid obstruction.
- **Calendar**:
    - Week/Day views now automatically center on the current day.
    - Removed task descriptions from calendar cards for cleaner UI.

### Fixed
- **Storage**:
    - **Cleanup Tool**: Enhanced "Bulk Delete" to support deep recursive cleanup (arbitrary folder depth).
    - **Security**: Hardened `storage.rules` to require `firestore.get()` checks for deletion (Managers/Admins only).
- **GPS**: Fixed watermark logic to correctly handle missing GPS data (displaying "GPS OFF" or omitting).

---

## [v0.1.290 - v0.1.300] - 2025-12-10

### Added
- **System Settings**:
    - **Storage Analyzer**: Added tool to calculate bucket usage and file counts.
    - **Quick Nav**: Added grid navigation for fast access to settings sections.
- **Workflow**:
    - **Unsaved Changes**: Added protection warning when closing Route Modal with unsaved edits.
    - **Loading States**: Added spinners to "Create/Update" buttons.

### Fixed
- **Storage Cleanup**: Fixed critical bug where cleanup tool failed due to wrong collection name (`tasks` vs `todos`).

---

## [v0.1.206] - 2025-12-08

### Added
- **Team Management**:
    - Redesigned Team page with "Premium Grid Cards".
    - Updated name formatting to full "First Last" (e.g., "Hazim Bitar").
- **Route IDs**:
    - Implemented **Atomic Route IDs** (e.g., `#1`, `#2`) resetting daily (`YYMMDD.COUNT`).

### Security
- **Dependencies**: Updated React dependencies and patched vulnerabilities.

---

## [v0.1.178] - 2025-12-06

### Added
- **Reports**:
    - **PDF Export**: Professional PDF generation with headers/footers; removed Legacy CSV export.
    - **Employee Performance**: Improved charts (switched to Stacked Bar).
- **Help**: Context-aware Help Modal with bilingual support (EN/AR).
- **Security**:
    - Completed RBAC (Role-Based Access Control) hardening.
    - Removed `service-account.json` from git history.

---

## [v0.1.171] - 2025-12-05

### Added
- **Auth**:
    - **Phone Authentication**: Implemented beta phone auth with invisible reCAPTCHA.
    - **User Approval**: New users start as "Pending" and require Admin approval.
    - **Audit Logs**: Enhanced login history tracking.
- **Docs**: Comprehensive `SETUP_GUIDE.md` for Mac/Windows.

---

## [v0.1.97 - v0.1.142] - 2025-11-30 to 2025-12-04

### Added
- **Roles**: Introduced **Administrator** role (Super User) and restricted "Viewer" role.
- **Reporting**:
    - **Customer History**: New report for tracking visit history.
    - **Visit Status**: Split reporting into sub-views.
- **UI**:
    - **Compact Cards**: Reduced whitespace in customer lists.
    - **Tips**: Added feature tips to modals.
- **Cleanup**: Added scripts to remove orphaned Auth users.

### Changed
- **Terminology**: Renamed "Visit" to **Delivery** throughout reports and UI.
- **Build**: Migrated Tailwind CSS to PostCSS build process for optimization.

---

## [v0.1.0 - Initial Release] - 2025-11-19 to 2025-11-28

### Added
- **Core Features**:
    - Task Management (CRUD) with Firebase.
    - User Management (Admin/Manager/Staff roles).
    - Calendar View (Month/Day).
    - Basic Reporting.
- **Localization**: Full Arabic/English support (i18n) with RTL layout.
- **Infrastructure**:
    - Firebase Hosting & Firestore setup.
    - GitHub Actions (initial attempts).
- **UI**:
    - "GoNow Planner" branding and favicon.
    - Premium "Gradient" styling foundations.

### Security
- **Hardening**: Removed API keys and secrets from version control.

