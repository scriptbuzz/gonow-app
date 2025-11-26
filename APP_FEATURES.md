# GoNow Planner - App Features Documentation

## 1. Authentication & User Management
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
*   **Domain Standardization**: System enforces/manages users within the `@qmehalbarakeh.com` domain.

## 2. Task Management (Delivery Routes)
*   **Comprehensive Task CRUD**: Create, Read, Update, and Delete delivery tasks.
*   **Route Planning**:
    *   **Multi-Stop Routes**: Add multiple customers (destinations) to a single task.
    *   **Customer Integration**: Select destinations directly from the managed customer list.
    *   **Stop Tracking**: Mark individual stops as "Completed" or "Pending" within a route.
    *   **Auto-Completion**: Task status automatically updates to "Completed" when all stops in the route are finished.
*   **Assignment**: Assign tasks to specific employees.
*   **AI Assistance**: Generate detailed task descriptions and instructions using AI.
*   **Scheduling**: Set due dates for delivery runs.

## 3. Customer Management
*   **Customer Database**: Centralized repository for all client information.
*   **Detailed Profiles**: Store Name, Address, City, Region, Contact Person, Phone Numbers, and GeoLocation links.
*   **Visual Coding**: Assign unique colors to customers for quick visual identification on the calendar.
*   **Management**: Managers can add, edit, and delete customer profiles.

## 4. Calendar & Planning View
*   **Interactive Calendar**:
    *   **Multiple Views**: Toggle between Month, Week, and Day views.
    *   **Smart Navigation**: Jump to today, previous/next periods.
*   **Visual Indicators**: Tasks are color-coded based on the primary customer in the route.
*   **Advanced Filtering**:
    *   **By Status**: Filter by Pending or Completed tasks.
    *   **By Date**: Custom date range filtering.
    *   **Role-Based Visibility**: Employees only see their assigned tasks, while Managers see the full team schedule.

## 5. Reporting & Analytics
*   **Manager Dashboard**: Dedicated view for tracking delivery performance.
*   **Key Metrics**:
    *   **Visited**: Customers who have received a delivery within the selected timeframe.
    *   **Not Visited**: Customers assigned to a route but not yet visited.
    *   **No Assignments**: Customers who were not scheduled for any deliveries in the timeframe.
*   **Data Export**: Download detailed CSV reports for each metric category (Visited, Not Visited, No Assignments) for offline analysis.

## 6. Technical & UI/UX Features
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
