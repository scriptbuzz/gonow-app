# Product Requirements Document (PRD) - GoNow Planner

**Version:** 1.0 (Draft)
**Status:** In Progress
**Product Owner:** User

---

## 1. Product Overview

### 1.1 Problem Statement
Logistics and delivery teams often struggle with fragmented communication, manual route planning, and lack of verifiable proof of delivery. Existing tools are either too complex (enterprise ERPs) or too simple (chat apps), leading to lost packages, inefficient routes, and lack of accountability.

### 1.2 Solution: GoNow Planner
**GoNow** is a modern, responsive web application designed to streamline local logistics. It combines route planning, team management, and verifiable delivery tracking (via photo proofs/GPS) into a single, cohesive dashboard. It empowers Managers to plan efficiently and Drivers to execute with clarity.

---

## 2. User Personas

### 2.1 Administrator (Super User)
*   **Needs**: Full system control, billing oversight, storage management, global configuration.
*   **Key Capabilities**: Manage Route IDs, configure storage policies, view audit logs, manage all users including Managers.

### 2.2 Manager
*   **Needs**: Plan daily routes, track team progress, manage customer database, view performance reports.
*   **Key Capabilities**: CRUD Routes/Customers, Assign Tasks, View Reports, Manage Staff.

### 2.3 Employee (Driver/Staff)
*   **Needs**: Clear list of daily tasks, simple proof-of-delivery capture, mobile-friendly interface.
*   **Key Capabilities**: View Assigned Routes, Update Status, Capture Photos, Read-Only Customer info.

### 2.4 Viewer
*   **Needs**: Passive monitoring of schedules.
*   **Key Capabilities**: Read-only access to Calendar and Public Dashboard.

---

## 3. Core Features & Functional Requirements

### 3.1 Authentication & Security
*   **Multi-Factor Auth**: Support for **Email/Password** and **Phone Number (OTP)** login.
*   **Invisible Security**: Integration of Invisible reCAPTCHA to prevent bot abuse.
*   **Approval Workflow**: New sign-ups default to a `PENDING` state. They cannot access data until explicitly approved by an Admin/Manager.
*   **Audit Logging**: Track all login events (IP, Device, Browser Time) and meaningful system actions.

### 3.2 Dashboard & Navigation
*   **Responsive Layout**:
    *   **Desktop**: Sidebar navigation, grid dashboards.
    *   **Mobile**: Bottom tabs or hamburger menu, single-column cards.
*   **Views**:
    *   **Calendar**: Month/Week/Day views. Day view must be highly detailed for route sequencing.
    *   **Quick Actions**: "New Route", "Add Customer" accessible from home.

### 3.3 Route Management (The Core)
*   **Atomic IDs**: Routes must use a human-readable, daily resetting ID format: `YYMMDD.Count` (e.g., `241213.1`, `241213.2`).
*   **Smart Routing**:
    *   Ability to group multiple **Customers** (stops) into a single defined **Route**.
    *   **AI Assist**: "Generate Description" button to auto-summarize the route plan based on selected customers.
    *   **Priorities**: Low, Medium, High flags.
*   **Execution**:
    *   **Status Workflow**: Pending -> In Progress -> Completed.
    *   **Auto-Complete**: Route marks as "Completed" automatically when all individual stops are done.

### 3.4 Proof of Delivery (Photo Module)
*   **Camera Interface**: Custom in-app camera (not just file picker) with Zoom support (Pinch/Slider).
*   **Watermarking**: Photos must be automatically processed client-side to burn in:
    *   **Store/Location Name**
    *   **User Name**
    *   **Timestamp**
    *   *(GPS Coordinates have been removed in favor of Location Name)*
*   **Restrictions**: Strict limit of **3 Photos per Stop** to conserve storage.
*   **Storage Architecture**: Files stored in Hive-partitioned paths: `proofs/year=YYYY/month=MM/day=DD/filename`.

### 3.5 Customer Management (CRM)
*   **Database**: Centralized list of clients with:
    *   Name, City, Region.
    *   Contact Person & Multiple Phones (Main/Secondary).
    *   **Geo-Location**: Direct links to Google Maps.
*   **Organization**:
    *   **Color Coding**: Assign specific colors to customers for visual recognition on the Calendar.
    *   **Sorting**: Alphabetical (A-Z) default.

### 3.6 Reporting & Analytics
*   **Report Types**:
    *   **Delivery Status**: Pie charts showing Delivered vs. Not Delivered.
    *   **Employee Performance**: Stacked bar charts showing volume and completion rates per driver.
    *   **Customer Volume**: Leaderboard of most active delivery destinations.
    *   **Customer History**: Detailed log of last visit dates per client.
*   **Export**: Professional **PDF Export** for all reports (branded header/footer).

### 3.7 System Settings (Admin Dashboard)
*   **Route Counter**: Manual override for the atomic Daily Route Counter.
*   **Storage Management**:
    *   **Analyzer**: Tool to scan and count total files/usage.
    *   **Bulk Delete**: Recursive cleanup tool to wipe old data by Month (e.g., "Delete Jan 2024").
    *   **Emergency Stop**: "Kill switch" to block all new uploads if quota is critical.
*   **App Status**:
    *   **Issue Reporting**: Internal ticket system for bugs (Severity levels, Developer comments).
    *   **Health Checks**: DB Connectivity, Online/Offline status.

---

## 4. Non-Functional Requirements

### 4.1 Performance
*   **Lazy Loading**: Heavy components (Calendar, Charts) must lazy load.
*   **Image Optimization**: All photos compressed to max 1024x1024px, 60% quality before upload.
*   **Startup**: HTML Skeleton loader for instant perceived performance.

### 4.2 Security
*   **RBAC**: Strict Firestore Security Rules.
    *   *Staff* can only edit their assigned routes.
    *   *Managers* have broad write access.
    *   *Pending* users have zero read access.
*   **Data Integrity**: Validation logic to prevent overwriting `dueDate` timestamps maliciously.

### 4.3 Reliability
*   **Offline Handling**: Graceful degradation (e.g., "You are offline" mode).
*   **Unsaved Changes**: Dirty form detection to prevent accidental data loss (Modals warn before closing).

---

## 5. UI/UX Guidelines

*   **Visual Identity**:
    *   **Primary Action**: "Premium Gradient" (`indigo-600` to `indigo-700`).
    *   **Destructive**: Red/Rose colors.
    *   **Typography**: Clean sans-serif (Inter/System).
*   **Components**:
    *   **Modals**: Use consistent `ConfirmationModal` for alerts (no native browser alerts).
    *   **Toasts**: Non-intrusive bottom-right notifications for success/error states.
*   **Mobile First**:
    *   Touch targets > 44px.
    *   No horizontal scrolling on main views.
    *   Text wrapping enabled for long names/badges.

---

## 6. Glossary
*   **Route**: A collection of delivery stops assigned to a driver for a specific day.
*   **Stop**: A single delivery at a Customer location.
*   **Proof**: A watermarked photo verifying delivery.
*   **Atomic ID**: A unique, sequential identifier that prevents duplicates (e.g., `#1`, `#2`).
