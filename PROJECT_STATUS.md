# GoNow App - Project Tracker

**Last Updated:** 2025-12-16 13:52 PM (Asia/Amman) | **Version:** v0.1.468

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



## Recent Updates (Dec 10, 2025)
- **Photo Documentation**:
    - **Optimization**: Implemented smart image compression (max 1024x1024, 60% quality) significantly reducing upload times and storage costs while maintaining proof legibility.
    - **Lazy Loading**: Added lazy loading to photo grids for improved modal performance.
    - **Storage Cleanup**: Ensuring photo references in Firestore are removed even if the file was already deleted from Storage.
- **UX Improvements**:
    - **Unsaved Changes**: Added a protection mechanism that warns users if they verify to close the Task Modal (or refresh the page) with unsaved edits.
    - **Loading States**: Added visual feedback (spinners, disabled state) to "Create/Update Task" buttons to prevent double-submissions and confusion.
    - **Standardized Alerts**: Replaced native browser `confirm()` dialogs with the custom, consistent `ConfirmationModal`.
- **Data Integrity**:
    - **Route ID Folder Naming**: Fixed storage paths to use the persistent `Route ID` (e.g., `Route_102...`) instead of `unassigned_route` for better traceability in Firebase Storage.
    - **Route Counter**: Exposed utility to reset/manage the daily route counter in system settings.

## Recent Updates (Dec 12, 2025)
- **Refactoring "Categories" to "Customers"**:
    - **Codebase Update**: Comprehensive refactoring of terminology across the entire application. "Categories" are now officially "Customers" to better align with the business domain.
    - **Data Structure**: Updated Firestore collection from `categories` to `customers`.
    - **Type Definitions**: Renamed `TaskCategory` to `Customer` and updated field `assigneeId` to `assignedTo` for better clarity.
    - **Reports**: All reports now reflect "Customer" terminology (e.g., "Customer Delivery Volume").
    - **Seeding**: Updated database seeding scripts to populate the `customers` collection.

## Recent Updates (Dec 12, 2025 - Part 3)
- **Refactoring "Tasks" to "Routes"**:
    - **Codebase Update**: Comprehensive refactoring of terminology across the entire application. "Tasks" are now officially "Routes" to better align with the delivery workflow.
    - **Data Structure**: Updated Firestore collection from `todos` to `routes`.
    - **Type Definitions**: Renamed `Todo` to `Route` and updated all related interfaces.
    - **Component Updates**: Renamed `TaskModal` to `RouteModal`. Refactored `Reporting` and `CalendarView` to use Route terminology.
    - **Storage**: Updated storage rules to use `route_photos` (renamed from `task_photos`) to match the new schema.
    - **Localization**: Updated English and Arabic translations to use "Route" specific terminology (e.g., "مسار" instead of "مهمة").
    - **Tests**: Updated all unit and E2E tests to reflect the new component names and data structures.

## Recent Updates (Dec 12, 2025 - Part 4)
- **UI & UX Unification**:
    - **Buttons**: Standardized all primary action buttons across the app (Login, Route Modal, Customer Management, etc.) to use a cohesive "Premium Gradient" style (`bg-gradient-to-r from-indigo-600 to-indigo-700`).
    - **Mobile Polish**: Improved the "About" page layout on mobile to fix spacing and text wrapping issues.
- **Photo Management**:
    - **Upload Limits**: Enforced a strict limit of **3 photos per stop** to prevent storage bloat. The camera/upload button now automatically hides when this limit is reached.
    - **Storage Architecture**: Migrated storage pathing to Hive-style partitioning (`proofs/year=YYYY/month=MM/day=DD/filename`) to improve BigQuery compatibility and file organization.
    - **Documentation**: Updated Help and About sections to reflect these limits and changes.
- **Customer Management**:
    - **Simplified Sort**: Removed "Newest" and "Oldest" sorting options to streamline the UI, focusing on Alphabetical sorting which is more relevant for route planning.

## Recent Updates (Dec 12, 2025 - Part 2)
- **Permissions & Security**:
    - **Fix**: Resolved "Permission Denied" error for Employees when saving tasks. Logic now strictly preserves the original timestamp of the `dueDate` if the date hasn't changed, ensuring compliant security rule validation.
- **UI Standardization**:
    - **Alerts**: Replaced native browser `alert()` and `confirm()` calls in `TaskModal` with the application's standard modals (`ConfirmationModal`, `InputModal`) for a consistent, premium experience.
    - **Photo Management**: Made delete icons for photos permanently visible (removed hover-only state) on mobile/desktop for better usability. Added explicit confirmation dialogs when discarding *pending* photos to prevent accidental data loss.
    - **Storage Analyzer**: Enhanced the analyzer to count and display the total number of files in addition to storage size. Updated description text for clarity.
- **Test Coverage**:
    - **Camera & Photos**: Achieved **~74% coverage** for `CameraCapture.tsx` component (verification of limits, zoom, permissions) and **~90% coverage** for `imageUtils.ts` (canvas operations, watermarking).

## Recent Updates (Dec 13, 2025)
- **Mobile Responsiveness**:
    - **Fix**: Resolved "ugly" UI wrapping issues on mobile devices where buttons and labels would overflow or not wrap properly.
    - **User Management**: Removed `whitespace-nowrap` from customer category badges to allow multi-line wrapping for long names.
    - **Calendar View**: Improved wrapping for customer indicators in the Day View.
    - **System Settings**: Allowed the "Delete Folder" button to adjust its height naturally on small screens.
    - **Reports**: Added `flex-wrap` to toolbar controls (Sort/Group) in Customer History and **Date Range Selector** across all reports to prevent horizontal overflow.
    - **Route Modal**: Optimized destination toolbar to wrap controls (Map/Optimize) on smaller viewports.
    - **User Details**: Fixed header layout on mobile to stack elements vertically, preventing the back button and user avatar from being misaligned.
    - **Report Issue**: Replaced "Edit Issue" and "Delete Issue" text buttons with compact icons (`Edit2`, `Trash2`) on mobile devices to prevent layout overflow. Text labels remain on desktop.
    - **Report Issue (Comments)**: Switched the developer comment input section to a vertical layout on mobile devices (`flex-col`) to prevent the input field and save button from overcrowding the row.
    - **Global Action Footers**: Applied `flex-wrap` proactively to the footer actions of `ConfirmationModal`, `InputModal`, `RouteModal`, `SystemSettings`, and `ReportIssues` to ensure buttons stack gracefully on extremely small screens instead of overflowing.
    - **Customer History Report**: Compacted the layout of "Sort" and "Group" controls on mobile (smaller text, tighter spacing) to prevent excessive whitespace and allow more controls to fit on a single row.
    - **Delivery Status Report**: Fixed misalignment issues in the status list items (Visited, Not Visited) on mobile by implementing better text truncation (`min-w-0`), checking overflow, and preventing content overlap.
    - **Report Issue Layout**: Refactored the layout to place the Issue Description (Title) on its own row below the header and action buttons. This allows the text to utilize the full screen width and eliminates the "ignored space" (gap) on the right side caused by the action buttons column.
    - **Data Seeding**: Updated the database seeding script to dynamically assign "App Issues" to random existing team members (from the seed list) instead of using hardcoded user IDs. This ensures all reported issues are linked to valid, active users in the system.
    - **Uniform Navigation**: Refactored `Reporting.tsx` to use the same "Dashboard Card -> Detail View" navigation pattern as `AppStatus.tsx`. This provides a consistent user experience where users select a feature (Report) from a main grid, and can navigate back via a breadcrumb header. This minimizes clutter and improves focus on mobile devices.
    - **Calendar Day View**: Updated the visual style of customer names in the Day View. Replaced the colored background with a subtle "Gray Box" style (`bg-gray-50`, `border-gray-100`) that mimics the Route Owner chip. The text retains the customer's specific color for identification, but the container is now neutral and cleaner.
    - **Status Indicators**: Changed the circular status indicator in Day View to a neutral gray (`bg-gray-100`, `text-gray-500`) instead of using status-specific colors (Green/Amber). This focuses attention on the customer color strip and reduces "rainbow" effects in the list.
    - **Month View Grid**: Enforced fixed heights (`h-[140px]`) and strict layout rules (`min-h-0`, `overflow-hidden`) for calendar cells in Month View. This prevents rows from expanding unevenly when some days have more tasks than others, ensuring a perfectly aligned, rigid grid structure.
    - **Day View Alignment**: Implemented strict column widths for "Customer" (`max-w-[200px]`) and "Assignee" (`w-60`) in the Desktop Day View. Removed the redundant "Date" column since the entire list is already grouped under a single day header. This transforms the list into a structured table-like layout where columns align perfectly vertically.
    - **Desktop Optimization**: Enhanced information density on large screens:
        - **Day View**: Expanded container to `max-w-7xl`. Redesigned row to show **Description** (under title) and moved **Customer** to a dedicated, wider column (`w-48`) on large screens. This provides a "dense but clean" table layout that reveals more context without clicking.
        - **Calendar**: Expanded Assignee (`lg:w-72`) and Customer (`lg:max-w-[300px]`) columns.
        - **Customers**: Increased column widths for Contact and City info (`lg:w-48`) to reduce truncation.
        - **User Tasks**: Refactored the task list in User Management to use a split view on desktop (`Title 33% | Description Flex`), allowing full descriptions to be visible without expanding the row height excessively.


## Recent Updates (Dec 14, 2025)
- **Mobile UI Unification**:
    - **Standardization**: Implemented a "Mobile-First" strategy for all management views, transitioning modals to "Bottom Sheet" style on mobile devices for better usability.
    - **Unified Headers**: Introduced `PageHeader` component to enforce consistent typography, spacing, and responsive action buttons across Team, Customer, and Reporting modules.
    - **Visual Consistency**: Refactored `UserManagement`, `Reporting`, `CustomerManagement`, and `SystemSettings` to share the same visual hierarchy and code structure.
    - **Clean Code**: Resolved type definition discrepancies and standardized color palettes (Flat Indigo vs Gradient).
    - **UI Refinement**: Removed redundant "Group By" controls from Customer History Report.
    - **Bug Fix**: Fixed Date Range filtering in "Customer Last Delivery Report".
    - **UI Update**: Hidden date range selection widgets for "Customer Last Delivery History" report to default to full history view, as per user request.
    - **UI Update**: Report Date Range Preset filter now persists visual selection state (e.g., "Last 7 Days") until manually overridden by custom date inputs.
    - **App Logic**: Excluded **Administrators** from "Business User" lists. They no longer appear in valid Route Assignee dropdowns or Employee Performance Reports, ensuring they are strictly treated as technical admins.
    - **UI Polish**: Standardized System Settings UI with clean description styles. Explicitly named scanned buckets ('proofs') in Storage Analyzer and renamed "Bulk Delete" to "Bulk Storage Delete" for clarity. Improved typography across all settings sections.
    - **New Feature**: Added **Data Backup & Restore** system. Administrators can now create full JSON snapshots of the database (Users, Customers, Routes, Issues), list previous backups, and restore them securely. Feature is gated for Admins only.
    - **Data Seeding**: Refined seeding script to:
        - Exclude Fridays (weekend) from schedule.
        - Extend date range (-30 to +14 days) for better reporting data.
        - Denser data generation (90% attendance).
    - **Deployment**: Successfully deployed v0.1.403 to Firebase Hosting.
	- **System Settings Refactor**:
        - **Tabbed Interface**: Organized settings into "Configuration" (Route, Warehouse, Camera) and "Maintenance" (Storage, Backups) tabs for better usability.
        - **Backup Error Handling**: Improved error messaging for backup operations to provide specific reasons for failures instead of generic alerts.
        - **Permissions**: Fixed "Access Denied" issues for Administrators by ensuring role checks use the persistent user profile from Firestore.
		
## Recent Updates (Dec 15, 2025)
- **App Status & Issue Reporting**:
    - **Democratized Access**: "App Status" page is now accessible to **Employees** and **Viewers**, strictly for reporting issues.
    - **View Restrictions**: "System Health" (Connectivity, Database, Resources) tab is now restricted to **Managers** and **Admins**. Employees only see the Issue Reporting interface.
    - **Self-Service Management**: All users can now **Edit** or **Delete** their *own* reported issues, empowering them to correct mistakes without Manager intervention.
    - **Bug Fix**: Resolved an issue where Employees could not see their submitted issues in the list due to a missing Firestore index on the compound query. Switched to client-side sorting for robust visibility.
    - **Documentation**: Updated Help and About sections (English/Arabic) to reflect these permission changes.

## Recent Updates (Dec 16, 2025)
- **Permissions & Security**:
    - **Admin Control**: Enhanced `UserManagement` to allow **Administrators** to edit and delete other Administrator accounts (previously restricted). This ensures top-level admins can manage the entire team structure.
    - **Employee Restrictions**: Enforced stricter rules in `CustomerManagement` and `UserManagement`. **Employees** can no longer access editing or deletion tools for customers or other team members, aligning with the "Least Privilege" security model.
- **Data Management**:
    - **Client-Side Seeding**: Implemented a robust "Reseed Data" feature accessible only to Administrators in System Settings. This allows authorized resets of the database state (Users, Customers, Routes) for testing or staging purposes without needing backend cloud function access.
    - **Permission**: The "Reseed Data" tool is strictly gated to the `ADMINISTRATOR` role.

## Recent Updates (Dec 16, 2025 - Part 2)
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


## Recent Updates (Dec 7, 2025)
- **Enhanced Help & Support**: Added context-aware Help Modal with detailed instructions for each page (Dashboard, Team, Reports, etc.) in English and Arabic. Improved UI with dynamic highlighting.
- **Login Improvements**: Added "About GoNow" link to the login screen, allowing users to view app features before signing in. Changed default calendar view to 'Week' upon login.
- **Data Reporting**: 
    - **PDF Export**: Implemented professional PDF export for all reports with headers, footers, and multi-page support. Replaced legacy CSV export.
    - **UI**: Added "Generated At" timestamp to report footer.
    - **Improved Seed Data**: Generated sparsified data for more realistic reports.
- **Photo Documentation**:
    - **Camera Capture**: Added in-app camera feature for delivery verification.
    - **Watermarking**: Photos are automatically watermarked with GPS coordinates, Timestamp, and User Name.
    - **System Control**: Added global Admin toggle to enable/disable camera features.
    - **Cloud Storage**: Securely stored in Firebase Storage.
- **Security**: Hardened Firestore rules with strict Role-Based Access Control (RBAC).
- **Route IDs**:
    - **Atomic Counters**: Implemented `YYMMDD.COUNT` format for Route IDs which resets daily.
    - **System Settings**: Added interface to manage and reset the daily counter.
- **UI Enhancements**:
    - **RTL Support**: Fixed input text alignment for Arabic (RTL) mode.
    - **Team Management**: Redesigned "Team" page with a premium Grid Card layout, larger avatars, and improved typography.

## Tech Stack

- **Frontend Framework:** React 18+ with TypeScript
- **Version Control:** Git (GitHub)
- **Deployment:** Docker & Firebase Hosting
- **Setup Guide:** [SETUP_GUIDE.md](./SETUP_GUIDE.md) (For provisioning Mac/Windows environments)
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
├── App.tsx                     # Main application component
├── index.tsx                   # Application entry point
├── types.ts                    # TypeScript type definitions
├── vite.config.ts              # Vite configuration
├── tsconfig.json               # TypeScript configuration
└── package.json                # Dependencies and scripts
```

## Core Features

### 1. Authentication System
- **Provider:** Firebase Authentication
- **Features:**
  - Email/password login
  - Persistent sessions
  - User role management (MANAGER, STAFF, ADMIN)
  - Protected routes based on roles

### 2. Task Management
- **Features:**
  - Create, read, update, delete tasks
  - Task assignment to users
  - Status tracking (Pending, In Progress, Completed)
  - Priority levels
  - Due dates with time
  - Category organization
  - **Photo Documentation**: Capture and view watermarked delivery photos.
  - Task search and filtering

### 3. Calendar View
- **Features:**
  - Monthly calendar visualization
  - Task display on calendar
  - Date-based task filtering
  - Visual task status indicators


### 4. Testing Strategy (v0.1.171+)
- **Unit & Component Testing:**
  - Framework: **Vitest** + **React Testing Library**
  - Command: `npm run test`
  - Focus: Utilities, pure logic, component interactions.
- **End-to-End (E2E) Testing:**
  - Framework: **Playwright**
  - Command: `npm run test:e2e`
  - Focus: Full browser flows, critical paths.

### 5. Category Management
- **Features:**
  - Create custom categories
  - Edit category names and colors
  - Delete unused categories
  - Category-based task filtering

### 5. User Management (Admin Only)
- **Features:**
  - Create new users
  - Edit user details
  - Delete users
  - Role assignment
  - User list with search

### 6. Reporting
- **Features:**
  - Task statistics
  - Status-based reports
  - User performance metrics
  - Category distribution

## Firebase Configuration

### Collections Structure

```
Firestore Database:
├── users/
│   └── {uid}
│       ├── name: string
│       ├── email: string
│       └── role: 'MANAGER' | 'STAFF' | 'ADMIN'
│
├── categories/
│   └── {categoryId}
│       ├── name: string
│       ├── color: string
│       └── createdAt: timestamp
│
└── tasks/
    └── {taskId}
        ├── title: string
        ├── description: string
        ├── status: 'Pending' | 'In Progress' | 'Completed'
        ├── priority: 'Low' | 'Medium' | 'High'
        ├── assignedTo: string (user uid)
        ├── category: string (category id)
        ├── dueDate: timestamp
        ├── imageUrl: string (optional)
        ├── createdBy: string (user uid)
        ├── createdAt: timestamp
        └── updatedAt: timestamp
```

### Current Firebase Status
- ✅ Firebase initialized successfully
- ✅ Authentication configured
- ✅ Firestore database connected
- ✅ Test user created: test@gonow.com (role: MANAGER)
- ⚠️ Service account key required for admin operations

## User Roles & Permissions

### ADMIN
- Full system access
- User management (create, edit, delete users)
- All MANAGER permissions

### ADMINISTRATOR
- Full system access
- Can manage all aspects of the application (users, tasks, customers, reports, app status)
- Equivalent to Super User

### MANAGER  
- Task management (create, edit, delete any task)
- Category management
- View all users
- Assign tasks to any user
- Access to reports

### STAFF
- View assigned tasks
- Update task status
- Mark tasks as complete
- Limited task creation

## Key Components Analysis

### App.tsx (Main Application)
- **Purpose:** Root component with authentication state management
- **Features:**
  - Firebase authentication listener
  - **Phone Authentication** with Invisible reCAPTCHA
  - **User Approval System** (Pending Role)
  - Route protection
  - Main navigation (Task List, Calendar, Users, Categories, Reports)
  - User context provider
  - Current logged-in user display

### LoginPage.tsx
- **Purpose:** Authentication interface
- **Features:**
  - Email/password form
  - Firebase signInWithEmailAndPassword
  - Error handling
  - Auto-redirect on success

### TaskModal.tsx
- **Purpose:** Task creation and editing interface
- **Features:**
  - Form with validation
  - Image upload support
  - Category selection
  - User assignment
  - Date/time picker
  - Priority selection
  - Status management

### UserManagement.tsx
- **Purpose:** Admin user management interface
- **Features:**
  - User list display
  - Search functionality
  - Create new user
  - Edit existing user
  - Delete user with confirmation
  - Role assignment

### CalendarView.tsx
- **Purpose:** Calendar-based task visualization
- **Features:**
  - Monthly calendar grid
  - Task markers on dates
  - Color-coded by status
  - Click to view task details

### CategoryManagement.tsx
- **Purpose:** Category CRUD operations
- **Features:**
  - Category list
  - Color picker for categories
  - Add/edit/delete operations
  - Usage tracking

## Detailed Feature Specifications (from APP_FEATURES.md)

### 1. Authentication & User Management
*   **Secure Login**: Firebase Authentication using Email and Password.
*   **Role-Based Access Control (RBAC)**:
    *   **Manager**: Full administrative access. Can manage users, customers, tasks, and view reports.
    *   **Employee**: Can view and manage their assigned tasks. Restricted from administrative functions.
    *   **Viewer**: Read-only access to the calendar and tasks.
*   **Team Management**:
    *   Managers can add new team members directly through the UI.
    *   Edit user details (Name, Email, Phone, Role).
    *   Remove users (soft delete/access revocation).
    *   **Name Formatting**: User names are displayed professionally as "First Initial. Last Name" (e.g., "R. Zureikat").
*   **Domain Standardization**: System enforces/manages users within the `@yourcompany.com` domain.

### 2. Task Management (Delivery Routes)
*   **Comprehensive Task CRUD**: Create, Read, Update, and Delete delivery tasks.
*   **Route Planning**:
    *   **Multi-Stop Routes**: Add multiple customers (destinations) to a single task.
    *   **Customer Integration**: Select destinations directly from the managed customer list.
    *   **Stop Tracking**: Mark individual stops as "Completed" or "Pending" within a route.
    *   **Auto-Completion**: Task status automatically updates to "Completed" when all stops in the route are finished.
*   **Assignment**: Assign tasks to specific employees.
*   **AI Assistance**: Generate detailed task descriptions and instructions using AI.
*   **Scheduling**: Set due dates for delivery runs.

### 3. Customer Management
*   **Customer Database**: Centralized repository for all client information.
*   **Detailed Profiles**: Store Name, Address, City, Region, Contact Person, Phone Numbers, and GeoLocation links.
*   **Visual Coding**: Assign unique colors to customers for quick visual identification on the calendar.
*   **Management**: Managers can add, edit, and delete customer profiles.

### 4. Calendar & Planning View
*   **Interactive Calendar**:
    *   **Multiple Views**: Toggle between Month, Week, and Day views.
    *   **Smart Navigation**: Jump to today, previous/next periods.
*   **Visual Indicators**: Tasks are color-coded based on the primary customer in the route.
*   **Advanced Filtering**:
    *   **By Status**: Filter by Pending or Completed tasks.
    *   **By Date**: Custom date range filtering.
    *   **Role-Based Visibility**: Employees only see their assigned tasks, while Managers see the full team schedule.

### 5. Reporting & Analytics
*   **Manager Dashboard**: Dedicated view for tracking delivery performance.
*   **Key Metrics**:
    *   **Visited**: Customers who have received a delivery within the selected timeframe.
    *   **Not Visited**: Customers assigned to a route but not yet visited.
    *   **No Assignments**: Customers who were not scheduled for any deliveries in the timeframe.
*   **Data Export**: Download detailed CSV reports for each metric category (Visited, Not Visited, No Assignments) for offline analysis.

### 6. Technical & UI/UX Features
*   **Mobile-First Design**:
    *   **Verified Responsiveness**: All core views (Calendar, Team, Customers) use responsive grid layouts (`grid-cols-1` on mobile -> multi-column on desktop).
    *   **Touch-Optimized**: Buttons and interactive elements have appropriate touch targets.
    *   **Adaptive Navigation**: Sidebar transforms into a slide-out drawer on mobile devices; header adjusts layout for smaller screens.
    *   **Mobile-Specific UI**: "Add" buttons condense to icons on mobile to save space; forms stack vertically for better readability.
*   **Real-time Updates**: Data syncs instantly across devices using Firebase Firestore.
*   **Modern UI**: Clean, professional interface built with Tailwind CSS.
*   **Data Integrity**:
    *   Sanitized inputs for data consistency.
    *   Production-grade unique IDs for all records.
    *   Confirmation modals for destructive actions to prevent accidental data loss.

## Git Workflow (Multi-Device)

To work on this project from multiple laptops (e.g., Laptop A and Laptop B) without conflicts, follow this "Happy Path" routine.

### The Golden Rule
**Always PULL before you start working, and PUSH when you are done.**

### Step-by-Step Routine

#### 1. Starting Work (On Laptop A)
**Before you touch any code:**
```powershell
git checkout main
git pull origin main
```
*This ensures you have the latest changes from Laptop B.*

#### 2. Doing the Work
- Make your changes.
- Test your changes.

#### 3. Finishing Work (On Laptop A)
**Before you switch devices:**
```powershell
git add .
git commit -m "Describe what you did"
git push origin main
```
*This saves your work to the cloud (GitHub/GitLab).*

---

#### 4. Switching to Laptop B
**Before you start working on Laptop B:**
```powershell
git checkout main
git pull origin main
```
*Now Laptop B has exactly what Laptop A pushed.*

### Handling Conflicts (If you forget)

If you forget to push from Laptop A and start working on Laptop B, you might get a "Merge Conflict" when you eventually try to push/pull.

1. **Stash your changes** (saves them temporarily):
   ```powershell
   git stash
   ```
2. **Pull the remote changes**:
   ```powershell
   git pull origin main
   ```
3. **Apply your stashed changes**:
   ```powershell
   git stash pop
   ```
4. **Resolve Conflicts**:
   - VS Code will show files with conflicts (highlighted in red/purple).
   - Open them and choose "Accept Current", "Accept Incoming", or "Accept Both".
5. **Commit and Push**:
   ```powershell
   git add .
   git commit -m "Resolved conflicts"
   git push origin main
   ```

## Dependencies

### Production Dependencies
```json
{
  "firebase": "^11.0.2",
  "react": "^18.3.1",
  "react-dom": "^18.3.1"
}
```

### Development Dependencies
```json
{
  "@types/react": "^18.3.12",
  "@types/react-dom": "^18.3.1",
  "@vitejs/plugin-react": "^4.3.3",
  "typescript": "~5.6.2",
  "vite": "^5.4.10"
}
```

## Scripts

- `npm run dev` - Start development server (port 3001)
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run deploy` - Deploy to Firebase Hosting (increments version automatically)
- `npm run dev-sync` - Sync workstation (git pull + npm install)
- `node scripts/createTestUser.js` - Create test user in Firebase

## Recent Changes & Fixes

### 2025-12-04
1. ✅ Migrated Tailwind CSS from CDN to PostCSS/Vite build process
2. ✅ Fixed dynamic class names for Tailwind purge compatibility
3. ✅ Deployed to Firebase Hosting (gonow-web.web.app)
4. ✅ Renamed "Assignee" to "Delivery Manager" in Task Modal (English & Arabic)
5. ✅ Re-deployed to Firebase Hosting
6. ✅ Implemented Lazy Loading for main components to optimize bundle size
7. ✅ Re-deployed optimized build to Firebase Hosting
8. ✅ Updated "About" and "Help" sections with latest feature details (English & Arabic)
9. ✅ Re-deployed content updates to Firebase Hosting
10. ✅ Added ability for Managers and Admins to delete reported issues
11. ✅ Re-deployed to Firebase Hosting
12. ✅ Added `dev-sync` script for one-command workstation synchronization
13. ✅ Updated `README.md` with Windows/Mac development workflow and deployment instructions
14. ✅ Configured project for deployment-first development workflow
15. ✅ **[Mac Deployment]** Optimized Tailwind build to exclude `node_modules`, reducing build time from 60s+ to ~3s.
16. ✅ **[Mac Deployment]** Updated `README.md` with Mac-specific deployment prep (security, MCP).
17. ✅ **[Documentation]** Updated package.json with correct repository URL.
19. ✅ Successfully deployed version **0.1.150** to Firebase Hosting.
20. ✅ **[Feature]** Implemented **Phone Authentication** with Invisible reCAPTCHA.
21. ✅ **[Feature]** Added **User Approval Workflow**: New users start as `Pending` and require Admin approval.
22. ✅ **[Feature]** **Complete Profile** step enforces name collection for mobile users.
23. ✅ **[Enhancement]** Updated **Login History** to track mobile numbers.
24. ✅ **[Enhancement]** Defaulted app language to English for new users.
25. ✅ **[Enhancement]** Updated `App.tsx` for real-time user profile sync (fixes specific UI bugs).
26. ✅ Successfully deployed version **0.1.171** to Firebase Hosting.
27. ✅ **[Fix]** Fixed Arabic text alignment for customer names on mobile devices (left-justified and auto-direction) to prevent truncation issues.
28. ✅ **[Feature]** Implemented full testing infrastructure: **Vitest** (Unit), **React Testing Library** (Component), and **Playwright** (E2E).
29. ✅ **[Doc]** Added comprehensive `SETUP_GUIDE.md` for provisioning Mac/Windows dev environments.
30. ✅ Successfully deployed version **0.1.172** to Firebase Hosting.
31. ✅ **[Feature]** Added **Customer Delivery Volume Report** to Reporting module, allowing users to see total deliveries per customer over a period.
32. ✅ Successfully deployed version **0.1.173** to Firebase Hosting.
33. ✅ Successfully deployed version **0.1.174** to Firebase Hosting.
34. ✅ **[Enhancement]** Updated Customer Delivery Volume Report to show **all customers** (including those with 0 deliveries), sorted by volume descending.
35. ✅ Successfully deployed version **0.1.175** to Firebase Hosting.
36. ✅ **[Enhancement]** Improved Employee Performance Report graphs using ComposedChart (Bars + Line) for better visualization of volume and completion rate.
37. ✅ Successfully deployed version **0.1.176** to Firebase Hosting.
38. ✅ **[Enhancement]** Reverted to simplified Stacked Bar Chart for Employee Performance report based on user feedback.
39. ✅ Successfully deployed version **0.1.177** to Firebase Hosting.
40. ✅ **[Enhancement]** Added comprehensive Integration Tests for App component and cleaned up E2E test setup.
41. ✅ Successfully deployed version **0.1.178** to Firebase Hosting.
42. ✅ **[Security]** **Audit & Remediation**: Removed accidentally tracked `service-account.json` from git history.
43. ✅ **[Security]** **Dependency Fix**: Patched high-severity vulnerability in `jws` package (`npm audit fix`).
44. ✅ **[Security]** **Global RBAC**: Implemented comprehensive Role-Based Access Control in `firestore.rules`.
    *   **Strict Write**: Users can only edit their own profile/tasks. Managers have full access.
    *   **Privilege Escalation Prevention**: Users cannot change their own roles.
    *   **Task Integrity**: Users cannot reassign tasks or change due dates.
    *   **Pending Users**: Unapproved users restricted from viewing sensitive Team/Customer data.
45. ✅ **[UX]** **Mobile Improvements**: Implemented auto-scroll to top when switching reports on mobile devices.
46. ✅ **[Stability]** **Frontend Hardening**: Updated `App.tsx` to delay data subscriptions until after authentication, preventing permission errors.
47. ✅ Successfully deployed version **0.1.187** (Secure & Hardened).
48. ✅ Successfully deployed version **0.1.197** to Firebase Hosting (Fixed failed login history logging).
49. ✅ **[UX]** **Standardized Error Messages**: Implemented `getFriendlyErrorMessage` to display user-friendly alerts instead of raw error codes across the app.
50. ✅ Successfully deployed version **0.1.198** to Firebase Hosting.
51. ✅ **[Feature]** **PDF Reports**: Added ability to download reports as PDF files.
52. ✅ Successfully deployed version **0.1.199** to Firebase Hosting.
53. ✅ **[UX]** **Enhanced PDF Reports**: Added headers, footers, standard margins, and hid UI controls (buttons, filters) in generated PDFs for a professional look.
54. ✅ Successfully deployed version **0.1.200** to Firebase Hosting.
55. ✅ **[Cleanup]** **Removed CSV Export**: Removed legacy CSV export functionality in favor of the new, more professional PDF reports. Updated documentation to reflect this change.
56. ✅ Successfully deployed version **0.1.203** to Firebase Hosting.
57. ✅ **[UI]** **Compact Team Cards**: Redesigned team member cards to be more compact, reducing whitespace and optimizing layout for better density.
58. ✅ **[UI]** **User Name Display**: Updated name formatting to display full First and Last names instead of abbreviating the First Name (e.g., "Hazim Bitar" instead of "H. Bitar").
61. ✅ **[Feature]** **Atomic Route IDs**: Implemented a secure, atomic counter for Route IDs (e.g., #1, #2) to ensure no skipped numbers or duplicates.
60. ✅ **[Feature]** **System Settings**: Added a new configuration page (Settings > System) for managing global app settings, including the route ID counter.
61. ✅ **[UI]** **Refined Calendar Views**:
    *   **Month View**: Simplified task titles to show `#{ID} {Driver}` (e.g., `#64 M.Smith`).
    *   **Day View**: Compacted layout to reduce whitespace and improve information density.
    *   **Typography**: Removed bold font weights from task titles for a cleaner look.
62. ✅ **[UX]** **Read-Only Task Titles**: Task titles are now auto-generated and read-only in the Task Modal to ensure consistency with the new Route ID system.
63. ✅ **[Feature]** **Route ID Format Update**: Switched Route IDs to `YYMMDD.COUNT` format (e.g., `241209.1`) for better daily tracking and sorting.
64. ✅ **[Feature]** **Daily Counter Reset**: Updated System Settings and Task Service to support daily resetting of route counters.
65. ✅ **[Refactor]** **Seeding Script Update**: Updated seeding data to use the new Route ID format and ensure atomic counter consistency.
66. ✅ **[Feature]** **Photo Capture**: Implemented complete photo documentation flow:
    *   **Camera Interface**: Built custom `CameraCapture` component with Zoom, Torch, and multi-photo support.
    *   **Watermarking**: `imageUtils` processes photos to burn in GPS/Time/User metadata using Canvas.
    *   **Integration**: Seamlessly integrated into `TaskModal`.
    *   **Storage**: Configured Firebase Storage and strict Security Rules.
    *   **Admin Control**: Added toggle in System Settings to control feature availability globally.
67. ✅ Successfully deployed version **0.1.290** to Firebase Hosting.
68. ✅ **[UX]** **System Settings Navigation**: Added "Quick Navigation" grid to the top of System Settings for fast access to Route, Warehouse, Camera, and Storage settings.
69. ✅ Successfully deployed version **0.1.291** to Firebase Hosting.
70. ✅ **[UX]** **System Settings Polish**: Fixed responsive layout for Bulk Delete tool and removed duplicate UI text.
71. ✅ Successfully deployed version **0.1.292** to Firebase Hosting.
72. ✅ **[Bug Fix]** **Storage Cleanup**: Fixed critical issue where the Cleanup Tool failed to query tasks due to incorrect collection name (`tasks` vs `todos`). This resolves the "Help Auto Cleanup" error.
73. ✅ Successfully deployed version **0.1.297** to Firebase Hosting.
74. ✅ **[Removal]** **Orphaned Photos**: Removed the "Auto Cleanup" feature to simplify system complexity and avoid index requirements. The "Bulk Delete (Monthly)" folder tool remains as the primary cleanup method.
75. ✅ Successfully deployed version **0.1.298** to Firebase Hosting.
76. ✅ **[UX]** **Bulk Delete Enhancements**: Improved "Bulk Delete" UX with smart defaults (Previous Month) and a user-friendly Month dropdown selector (Jan, Feb, etc.).
77. ✅ Successfully deployed version **0.1.299** to Firebase Hosting.
78. ✅ **[Bug Fix]** **Comprehensive Cleanup**: Updated "Bulk Delete" to ensure it scans for and deletes any top-level files in the month folder, in addition to the Route ID index folders. This ensures empty folders are properly removed by Firestore.
79. ✅ Successfully deployed version **0.1.300** to Firebase Hosting.
80. ✅ **[Bug Fix]** **Deep Recursive Cleanup**: Upgraded "Bulk Delete" logic to support arbitrary folder depth (e.g., Year/Month/Day/Route/File). This resolves issues where photos organized by 'Day' subfolders were not being detected or deleted.
81. ✅ Successfully deployed version **0.1.301** to Firebase Hosting.
82. ✅ **[Docs]** **Help & About Update**: Updated `en.json` and `ar.json` help instructions to reflect the new "Bulk Delete" features and updated the copyright year to 2026.
83. ✅ Successfully deployed version **0.1.302** to Firebase Hosting.
84. ✅ **[Security]** **Storage Rules Hardening**: Conducted a security audit and identified a critical weakness where any authenticated user could delete storage files. Updated `storage.rules` to enforce `firestore.get()` checks, restricting deletion strictly to Managers and Administrators.
85. ✅ Successfully deployed version **0.1.303** to Firebase Hosting.
86. ✅ **[UX]** **Standardized Prompts**: Replaced browser-native `confirm()` and `prompt()` in System Settings with application-standard `ConfirmationModal` and new `InputModal` components. This improves UI consistency and works better on mobile devices.
87. ✅ Successfully deployed version **0.1.304** to Firebase Hosting.
88. ✅ **[Feature]** **Storage Usage Calculator**: Added a "Calculate Storage Usage" feature in System Settings. This scans the 'proofs' and 'task_photos' folders recursively to estimate the current bucket size usage, helping admins manage quota.
89. ✅ **[UX]** **Consistent Settings UI**: Refined the System Settings interface to use standard modal dialogs for all critical actions and ensure visual consistency across all sections.
90. ✅ Successfully deployed version **0.1.307** to Firebase Hosting.
91. ✅ **[UX]** **Storage Analyzer Upgrade**: Enhanced the "Bucket Usage" feature with a dedicated "Storage Analyzer" card, improving visual consistency. Optimized logic to handle large nested folders more robustly with error handling and displaying results in GB/MB.
92. ✅ Successfully deployed version **0.1.308** to Firebase Hosting.
93. ✅ **[Feature]** **Smart GPS Watermark**: Updated photo watermarking logic to explicitly check for GPS coordinates. If GPS is missing, "GPS OFF" is now stamped on the photo instead of generic text. It also now supports displaying *both* specific location names (e.g., store name) and GPS coordinates simultaneously if available.
94. ✅ Successfully deployed version **0.1.309** to Firebase Hosting.
95. ✅ **[UX]** **Calendar Improvements**: Updated Calendar Week and Day views to center the current day on screen automatically. Removed task descriptions from calendar cards to reduce clutter and improve readability on smaller screens.
96. ✅ Successfully deployed version **0.1.310** to Firebase Hosting.
97. ✅ **[Bug Fix]** **GPS Watermark Logic**: Fixed an issue where the camera watermark would display GPS coordinates even if they were invalid or missing (due to React passing partial objects). Now explicitly checks for valid coordinate existence before passing them to the watermark service, ensuring "GPS OFF" displays correctly when location data is unavailable.
98. ✅ Successfully deployed version **0.1.311** to Firebase Hosting.
99. ✅ **[Enhancement]** **Live GPS**: Updated `CameraCapture` to fetch live GPS coordinates from the device instead of relying on the static destination coordinates. This ensures that the watermark accurately reflects the user's actual location (or lack thereof), correctly displaying "GPS OFF" if the device's location services are disabled.
100. ✅ Successfully deployed version **0.1.312** to Firebase Hosting.
101. ✅ **[UX]** **GPS Status Indicator**: Added a visual GPS status indicator to the camera overlay. This informs the user whether the GPS is "Acquiring..." or "Locked" (with coordinates visible), ensuring they know the status before taking a photo. This resolves ambiguity about when geolocation data is actually available for the watermark.
102. ✅ Successfully deployed version **0.1.314** to Firebase Hosting.
103. ✅ **[Bug Fix]** **GPS Reliability**: Relaxed GPS strictness to prevent timeouts. Increased timeout to 15s (from 5s) and allowed caching of recent positions (up to 10s old) to ensure faster locks. Added detailed error messaging (e.g., "Signal Lost") to the camera UI to help diagnose specific hardware/permission issues.
104. ✅ Successfully deployed version **0.1.315** to Firebase Hosting.
105. ✅ **[Revert]** **GPS Feature Removal**: Reverted the live GPS tracking and watermark feature within `CameraCapture` as requested. The application returned to using the original logic of passing location data via props (which may be static or pre-determined), effectively disabling the live device GPS requirement and UI overlay.
106. ✅ Successfully deployed version **0.1.316** to Firebase Hosting.
107. ✅ **[Change]** **Watermark Update**: Completely removed GPS coordinates (and the "GPS OFF" fallback) from the photo watermark. Photos now only display the Store/Location Name (if available), User Name, and Timestamp, de-cluttering the proof images.
108. ✅ Successfully deployed version **0.1.317** to Firebase Hosting.
109. ✅ **[Enhancement]** **Camera Zoom**: Added Pinch-to-Zoom gesture support to the camera interface. While a zoom slider is already present (conditionally, if hardware supports it), users can now naturally pinch the viewfinder to control the zoom level, providing a better native app experience.
110. ✅ Successfully deployed version **0.1.320** to Firebase Hosting.
111. ✅ **[UX]** **Universal Zoom & Layout**: Implemented a software zoom fallback (up to 3x) so that ALL users can now see and use the zoom slider/gestures, even if their device hardware doesn't report native zoom capabilities. Also adjusted the layout of the "Tap circle to capture" text, moving it down into the black footer area for better visibility and cleaner separation from the camera viewfinder.
112. ✅ Successfully deployed version **0.1.321** to Firebase Hosting.
113. ✅ **[UX]** **Camera Footer Cleanup**: Removed the "Tap the white circle below" helper text from the camera UI to prevent overlapping with the zoom slider on smaller mobile screens (e.g., Samsung Galaxy A54). Increased the footer height slightly to ensure the "Ready to Capture" status badge has ample breathing room relative to the zoom controls.
114. ✅ Successfully deployed version **0.1.322** to Firebase Hosting.
115. ✅ **[UX]** **Minimal Camera Status**: Removed the "Ready to Capture" text from the initial camera state. The status badge now only appears *after* the first photo is taken (showing "Captured 1 of 3", etc.), creating a cleaner, obstruction-free viewfinder for the initial shot.
116. ✅ Successfully deployed version **0.1.323** to Firebase Hosting.
117. ✅ **[UX]** **Camera Layout Refinement**: Relocated the "Captured X of Y" status badge to the very bottom of the footer, underneath the capture button. This ensures it creates zero obstruction to the zoom slider or viewfinder, utilizing the previously empty space at the bottom of the screen.
118. ✅ Successfully deployed version **0.1.324** to Firebase Hosting.
119. ✅ **[Docs]** **Help & About Update**: Updated the application help modal (`locales/en.json`, `locales/ar.json`) to include specific instructions about the new camera features (zoom pinch/swipe) and the removal of GPS coordinates in favor of Store Name/Time watermarks. Also updated the "About" page to reflect these media handling changes.
120. ✅ Successfully deployed version **0.1.325** to Firebase Hosting.
121. ✅ **[Performance]** **Optimized App Loading**: Implemented an immediate "skeleton" loading screen in `index.html` to reduce perceived wait time on mobile. This loader appears instantly while the JavaScript bundle is downloading.
122. ✅ **[UX]** **Seamless Transition**: Unified the loading experience so the initial HTML loader transitions seamlessly into the React app loader (while checking authentication), eliminating the "white screen" flash that previously occurred during startup.
123. ✅ Successfully deployed version **0.1.326** to Firebase Hosting.
124. ✅ **[UX]**    - **Mobile Responsiveness**: Fixed multiple UI wrapping issues (Badges, Toolbars, Buttons) across the app to prevent overflow and ensure a clean, professional look on small screens.
125. ✅ Successfully deployed version **0.1.327** to Firebase Hosting.
126. ✅ **[Security]** **Admin Permissions**: Unlocked `UserManagement` for **Administrators** to allow them to edit/delete other Admin accounts, fixing a previous "lockout" logic error.
127. ✅ **[Security]** **Employee Restrictions**: Hardened UI logic to strictly hide "Edit" and "Delete" buttons for Customers and Users when logged in as an **Employee**.
128. ✅ **[Feature]** **Reseed Tool**: Added an "Admin-Only" Data Reseed button in System Settings, powered by a new client-side service (`clientSeedingService.ts`) to reset the environment safely.
129. ✅ Successfully deployed version **0.1.328** to Firebase Hosting.

## Known Issues & TODO
 
 ### High Priority
- [ ] Test Firebase authentication flow completely
- [ ] Verify task CRUD operations work correctly
- [ ] Test image upload functionality
- [ ] Verify role-based access control
- [ ] Test all user management features

### Medium Priority
- [ ] Test PDF Export pagination on various report sizes
- [ ] Add unit tests for components
- [ ] Implement error boundaries
- [ ] Add loading states for async operations
- [ ] Improve mobile responsiveness
- [ ] Add data validation on forms

### Low Priority
- [ ] Optimize bundle size
- [ ] Add PWA capabilities
- [ ] Implement dark mode
- [ ] Add export functionality for reports
- [ ] Add task comments/notes feature

### Technical Debt
- [x] Replace CDN Tailwind with built version for production
- [ ] Add proper TypeScript strict mode
- [ ] Implement proper error logging
- [ ] Add API rate limiting considerations
- [ ] Set up CI/CD pipeline

## Environment Setup

### Required Environment Variables
```
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_auth_domain
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

### Test Credentials
- **Email:** test@gonow.com
- **Password:** password123
- **Role:** MANAGER
- **UID:** ogkmlkbg0pVmCte1VYWu8p8S7Dq1

## Development Notes

### Firebase Rules Needed
// Firestore Security Rules (Implemented v0.1.187)
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Helper Checkers
    function isAuthenticated() { return request.auth != null; }
    function isApproved() { return get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role != 'PENDING'; }
    function isManager() { return get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role in ['MANAGER', 'ADMINISTRATOR']; }

    // See firestore.rules for full implementation details
  }
}
```

### Browser Compatibility
- Chrome/Edge: ✅ Tested and working
- Firefox: ⚠️ Not tested
- Safari: ⚠️ Not tested
- Mobile browsers: ⚠️ Not tested

## Performance Considerations

1. **Firestore Queries:** Implement pagination for large datasets
2. **Image Uploads:** Consider compression before upload
3. **Real-time Updates:** Use Firestore snapshots judiciously
4. **Bundle Size:** Tailwind CSS is now optimized via PostCSS purge.

## Security Considerations

1. **Authentication:** Firebase handles securely
2. **Authorization:** ✅ Implemented strict Firestore security rules (RBAC).
3. **Data Validation:** Add server-side validation (partially covered by rules).
4. **File Uploads:** Validate file types and sizes.
5. **API Keys:** Use environment variables (currently exposed in .env).
6. **Git Hygiene:** Secrets (`service-account.json`) removed from tracking. `SECURITY_AUDIT.md` created.

## Next Steps for Development

1. Complete authentication testing with test user
2. Test all CRUD operations for tasks
3. Verify role-based access control
4. Test image upload functionality
5. Implement proper error handling
6. Add loading indicators
7. Write unit tests
8. Optimize for production
9. Deploy to hosting service

## Useful Commands

```bash
# Start development server
npm run dev

# Create test user
node scripts/createTestUser.js serviceAccountKey.json test@gonow.com password123 "Test Manager"

# Build for production
npm run build

# Preview production build
npm run preview

# Cleanup orphaned Auth users (users deleted from Firestore)
npm run cleanup-users
```

## Project Status: 🟢 Live / In Development

- ✅ Core features implemented
- ✅ Firebase configured
- ✅ Production deployment active (gonow-web.web.app)
- ⚠️ Testing in progress
- ❌ Comprehensive testing needed

---

**Note:** This tracker should be updated as the project evolves. Always refer to this document when working on the GoNow project.
