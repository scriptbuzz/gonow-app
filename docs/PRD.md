# Product Requirements Document — GoNow Logistics Planner

**Version**: 0.1.814
**Last Updated**: April 2026
**Status**: Production

---

## 1. Overview

GoNow is a cloud-based logistics management platform for delivery operations. It enables managers to plan and assign delivery routes, employees to execute stops and capture proof-of-delivery, and administrators to monitor system health and manage the organization.

The platform is built as a single-page web application optimized for both desktop management workflows and mobile field operations.

---

## 2. Target Users

| Persona | Description | Primary Device |
|---|---|---|
| **Operations Manager** | Plans routes, assigns work, monitors KPIs, exports reports | Desktop |
| **Delivery Employee** | Views assigned routes, marks stops complete, captures photo proofs | Mobile |
| **Administrator** | Manages users, configures system, monitors security audit logs | Desktop |
| **Viewer** | Read-only monitoring of operations | Desktop/Mobile |

---

## 3. User Roles & Permissions

| Capability | Admin | Manager | Employee | Viewer | Pending |
|---|:---:|:---:|:---:|:---:|:---:|
| View Dashboard | ✓ | ✓ | ✓ | ✓ | ✗ |
| View Calendar | ✓ | ✓ | Own routes | ✓ | ✗ |
| Create / Edit Routes | ✓ | ✓ | ✗ | ✗ | ✗ |
| Complete Route Stops | ✓ | ✓ | Own routes | ✗ | ✗ |
| Capture Photo Proofs | ✓ | ✓ | Own routes | ✗ | ✗ |
| Manage Customers | ✓ | ✓ | View only | ✗ | ✗ |
| Manage Products | ✓ | ✓ | ✗ | ✗ | ✗ |
| Manage Fleet / Vehicles | ✓ | ✓ | ✗ | ✗ | ✗ |
| Manage Team Members | ✓ | ✗ | ✗ | ✗ | ✗ |
| Warehouse & Picking | ✓ | ✓ | ✗ | ✗ | ✗ |
| Reporting & Exports | ✓ | ✓ | ✗ | ✗ | ✗ |
| System Settings | ✓ | ✗ | ✗ | ✗ | ✗ |
| Login History (Audit) | ✓ | ✗ | ✗ | ✗ | ✗ |
| View System Health | ✓ | ✓ | ✗ | ✗ | ✗ |
| Report Issues | ✓ | ✓ | ✓ | ✓ | ✗ |

**PENDING** users are locked out until an Administrator assigns them a role.

---

## 4. Feature Requirements

### 4.1 Command Center (Dashboard)

- Display real-time KPIs with 7-day rolling window:
  - Delivery completion rate (%)
  - Active routes count
  - Vehicle status breakdown
  - Employee performance (deliveries per driver)
  - Customer on-time delivery rate
  - Total distance traveled
- Charts: bar charts, pie charts, trend lines using Recharts
- Auto-refresh every 5 minutes; manual refresh available
- Accessible to all authenticated roles

### 4.2 Delivery Calendar

- Three views: Month, Week, Day
- Display routes color-coded by customer
- Filter by: status (Pending/Completed), date range
- Mobile: default to Day view
- Click route → opens RouteEditor
- Create route directly from calendar date click

### 4.3 Route Management

**Route Creation:**
- Title auto-generated if blank: `Rt#[ID] | [Date] | [N] Stops | [Assignee Initials]`
- Route ID format: `yyyyMMdd.sequence` (e.g., `20260415.3`) — atomic daily counter
- Fields: title, description, due date, assignee (employee), priority
- Add destinations via:
  - Search and select from Customer database
  - Bulk-select from Customer Management
  - Manual entry with address
- Assign products per stop (SKU + quantity)
- Optional route optimization (see 4.3a)

**Route Execution (Employee):**
- Employee sees only their assigned routes
- Mark individual stops as complete
- Add comments per stop
- Capture photo proofs (max 3 per stop)
- Save progress at any point

**Route Constraints:**
- Employees cannot reassign routes or change due dates
- Status transitions: PENDING → COMPLETED only

#### 4.3a Route Optimization

- **Primary**: Google Directions API — calculates real road distances, waypoint ordering, polyline
- **Fallback**: Client-side 2-Opt heuristic (nearest-neighbor) — no API cost, no external dependency
- Max 25 waypoints for Google API
- Display optimized route on Leaflet map with polyline
- Show total estimated distance after optimization

### 4.4 Photo Proof of Delivery

- Enforce maximum 3 photos per stop
- Auto-watermark with: timestamp, driver name, location label
- Storage structure: `proofs/city={city}/year={YYYY}/month={MM}/day={DD}/...`
- File constraints: max 5MB, image content types only
- Admin can: block all new uploads globally, set auto-cleanup after N days
- Manager/Admin can delete photos
- Camera can be disabled globally from System Settings

### 4.5 Customer Management

- Fields: name, address, city, region, contact name, phone numbers (up to 3), coordinates, color label
- Server-side paginated list (cursor-based, infinite scroll)
- Case-insensitive prefix search via `searchKey` field
- Multi-select for bulk route creation
- Color coding for visual identification on map

### 4.6 Product Management

- Fields: name, SKU, category, price, unit, image URL, in-stock flag, quantity
- Server-side paginated list with infinite scroll
- Filter by: category, stock status
- Search by name/SKU (case-insensitive)

### 4.7 Fleet Management

- Vehicle registry: make, model, year, VIN, license plate, mileage, status, assigned employee
- Vehicle statuses: ACTIVE, MAINTENANCE, INACTIVE
- Vehicle types: TRUCK, VAN, BIKE, CAR
- **Maintenance tracking** per vehicle:
  - Types: Oil Change, Tire Rotation, Brake Service, Inspection, Battery, Repair, Other
  - Fields: date, cost, provider, mileage at service, notes
  - History sorted newest-first

### 4.8 Team Management

- Create, edit, delete user accounts
- Assign roles: Administrator, Manager, Employee, Viewer
- View assigned routes per employee
- Filter users by role
- Role badges for visual identification
- New users start as PENDING until Administrator approves

### 4.9 Warehouse & Picking

Two tabs:

**Picking Manifest:**
- Aggregated product list for upcoming routes
- Print-friendly picking sheet organized by route
- Date range filter

**Inventory & Loading:**
- Consolidated warehouse stock view with route assignments
- Export to PDF or Excel

### 4.10 Reporting

Report types:
- **Visit Status**: route completion percentages
- **Customer History**: delivery frequency per customer
- **Employee Performance**: deliveries per driver, on-time %
- **Customer Delivery Volume**: order size trends over time
- **Fleet Status**: vehicle utilization and maintenance costs

Common controls:
- Date range picker (default: current month)
- PDF export via html2canvas + jsPDF
- Excel/CSV export via jszip + file-saver
- Print-friendly stylesheet

### 4.11 System Settings (Admin only)

- Warehouse location: coordinates + Google Maps link
- Camera feature: global enable/disable toggle
- Storage management: block uploads, auto-cleanup after N days
- Route ID counter management (reset daily sequence)
- Data seeding: populate demo data (configurable industry, city, customer count, history window)
- Emergency cleanup: delete photos older than N days

### 4.12 App Status

**System Health** (Manager + Admin):
- Database connectivity status
- Storage utilization
- Photo cleanup schedule

**Report Issue** (All roles):
- Create support tickets with severity: LOW, MEDIUM, HIGH, CRITICAL
- Auto-assigned ticket number
- Status tracking: PENDING → CLOSED
- Developer comment field

**Login History** (Admin only):
- Audit log of all login events (success and failure)
- Fields: user, timestamp, platform, browser, IP address
- Failure reason recorded

---

## 5. Non-Functional Requirements

### 5.1 Internationalization
- Full English and Arabic support
- RTL layout for Arabic
- Browser language auto-detection with localStorage fallback
- Date formatting follows locale (en-US / ar)

### 5.2 Security
- All data access enforced at Firestore and Storage rules level (server-side)
- Frontend role checks are defense-in-depth only
- Users cannot escalate their own role
- Unauthenticated access: login failure logging only
- Photo reads restricted to Manager/Administrator
- All admin operations require ADMINISTRATOR role verification in Cloud Functions

### 5.3 Performance
- Cursor-based pagination for all list views (no full collection scans)
- Aggregation API for document counts
- Lazy chunk splitting: react, firebase, ui, maps, pdf in separate bundles
- Dashboard limited to 7-day rolling window for query efficiency

### 5.4 Offline & Mobile
- Mobile-first responsive design (Tailwind CSS)
- Calendar defaults to Day view on mobile
- Touch-optimized controls

### 5.5 Accessibility
- Sidebar hides on mobile with toggle
- Full-width modals on small screens

---

## 6. Key User Flows

### Create and Execute a Route
1. Manager opens Calendar or Route Management → Create Route
2. Add destinations (from customer DB or manual entry)
3. Optionally optimize route order
4. Assign employee and due date → Save
5. Employee sees route on their Calendar
6. Employee opens route → marks stops complete, captures photos
7. Manager monitors completion on Dashboard or Calendar

### Onboard a Team Member
1. Admin opens Team Management → Add User
2. Enter name, email, phone, password, role
3. System creates Firebase Auth user without ending admin session
4. User logs in → sees PENDING screen until Admin confirms role
5. Admin sets role → user gains access per role permissions

### Bulk Route Creation from Customers
1. Manager opens Route Management → Customer tab
2. Multi-select customers
3. Click "Create Route from Selection"
4. RouteEditor opens with pre-populated stops
5. Assign employee and date → Save

### Generate a Report
1. Manager opens Reporting → select report type
2. Set date range
3. Review charts and tables
4. Export as PDF or download as Excel
