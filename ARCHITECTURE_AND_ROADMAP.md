# Architecture & Technical Roadmap

**Last Updated**: 2026-01-08  
**Status**: Living Document  
**Current Version**: v0.1.775**Purpose**: Centralized tracking of technical debt, architectural improvements, security audits, and domain-specific roadmap items.

---

## 🏗️ Architecture & Refactoring Plan

### 1. Clean Architecture (Priority: Medium)
**Goal**: Decouple data fetching from View components to improve maintainability and testing.
*   **Problem**: `App.tsx` and `RouteEditor.tsx` are monolithic (God Objects). `App.tsx` manages all global listeners (>1000 lines).
*   **Action Plan**:
    *   [ ] **Service Extraction**: Move `useEffect` listeners for Users, Customers, and Routes into dedicated Service classes or Custom Hooks.
    *   [ ] **Data Context**: Create a `GlobalStore` or `DataProvider` using React Context (done for Auth, needed for Data).
    *   [ ] **Refactor RouteEditor**: Extract logic into `useRouteEditor` hook. View should only handle rendering.
    *   [ ] **Refactor Settings**: Split `SystemSettings.tsx` into sub-components (`DeliverySettings`, `RouteCounters`, `Maintenance`).

### 2. Client Performance (Priority: Medium)
**Goal**: Reduce initial load time.
*   **Action Plan**:
    *   [ ] **Lazy Loading**: Implement `React.lazy()` for heavy tabs (`WarehouseView`, `Reporting`, `SystemSettings`, `RouteEditor`).
    *   [ ] **Suspense UI**: Add branded loading skeletons while fetching code chunks.

### 3. Reporting & Document Engine (Priority: High)
**Goal**: Unified, high-fidelity export system.
*   **Accomplished**:
    *   [x] **Standardized PDF/Print Components**: Built `DownloadButton.tsx` and unified `Reporting.tsx` and `WarehouseView.tsx`.
    *   [x] **High-Fidelity PDF**: Replaced native browser print with `html2canvas` + `jsPDF` for layout preservation.

---

## 🎨 UI/UX Design System (The "Sexy UI" Initiative)

### 1. "Clean Professional" Transition (Priority: High)
**Goal**: Move from "Functional/Glassmorphism" to a "Premium White/Clean" aesthetic.
*   **Standards**: `rounded-2xl`, `border-gray-100`, soft shadows, uppercase tracking-wide headers, and ringed avatars.
*   **Status**:
    *   [x] **Fleet Management**: Fully beautified (Desktop Table + Mobile Cards).
    *   [x] **Warehouse View**: Picking Manifest, Loading Plan, and Inventory Status overhauled.
    *   [x] **Reporting**: All sub-reports (Visit Status, Employee Performance, etc.) modernized.
    *   [ ] **In Progress**: `CustomerManagement.tsx` and `UserManagement.tsx`.
    *   [ ] **Next**: **Logistics Dashboard** (Command Center) cards and main map UI.

### 2. Information Architecture & UX
*   **Accomplished**:
    *   [x] **Menu Refactoring**: Renamed "Manage Team" -> "Team Management", "Manage Delivery" -> "Route Management", "Manage Products" -> "Product Management".
    *   [x] **Sidebar Logic**: Reordered navigation for operational flow (Route Management prioritized).

---

## 🚚 Logistics Domain Improvements

### 1. Data Integrity (Priority: CRITICAL)
**Goal**: Prevent inventory corruption during concurrent updates.
*   **Issue**: `batchUpdateInventory` uses sequential `updateDoc` calls. Network failure leads to partial updates.
*   **Fix**: Rewrite to use **Firestore Write Batch** or **Transactions** for atomic operations.

### 2. Geocoding & Addressing (Priority: CRITICAL)
**Goal**: Robust location accuracy.
*   **Issue**: Coordinates rely on Regex parsing of pasted Google Maps URLs. Extremely brittle.
*   **Fix**: Integrate a **Geocoding API** (Google Places, Mapbox, or Nominatim) to validate and standardizing inputs.

### 3. Route Optimization
**Goal**: Efficient driving routes.
*   **Issue**: Current "Optimization" is minimal Haversine (geometric sort).
*   **Fix**:
    *   **Short Term**: Label as "Geometric Sort".
    *   **Long Term**: Integrate **Distance Matrix API** (OSRM/GraphHopper) for drive-time optimization.

### 4. Search & Discovery
**Goal**: Find customers instantly using fuzzy logic.
*   **Action**:
    *   Implement `searchKeywords` array in Firestore (lowercase names/phones) for robust substring search.
    *   Alternatively, integrate a client-side search library (Fuse.js) for datasets < 10k items.

---

## 🔒 Security Baseline & Audits

| Audit Area | Status | Date Verified | Notes |
|:---:|:---:|:---:|---|
| **Git Secrets** | ✅ PASS | 2025-12-25 | `service-account.json` & `.env.production` ignored. Verified. |
| **Firestore Rules** | ✅ PASS | 2025-12-25 | Strong RBAC (`isManager`, `isApproved`). |
| **Storage Rules** | ✅ PASS | 2025-12-25 | `delete` restricted to Admin. Size limit 5MB. Hive partitioning enforced. |
| **XSS Prevention** | ✅ PASS | 2025-12-25 | No `dangerouslySetInnerHTML`. Inputs sanitized by React. |
| **Dependencies** | ⚠️ WARN | 2025-12-25 | Low/Mod risk in dev-dependencies (`jsondiffpatch`). Monitor. |

### Outstanding Security Tasks
*   [ ] **Rate Limiting**: `app_status` collection allows unauthenticated creates (logic: logging login failures). Needs schema validation or Cloud Function rate limiting to prevent spam.
*   [ ] **Validation**: Add Firestore Schema validation rules for `products` (price > 0, quantity >= 0).

---

## ⚡ Scalability & Performance

### 1. Data Scalability
*   **Status**: Mixed.
*   **Completed**: `ProductService` and `CustomerService` support pagination.
*   **Risk**: `App.tsx` global listeners fetch **ALL** users/active routes. This will degrade after 500+ active users.
*   **Fix**: Convert Global Listeners to on-demand keyed subscriptions or paginate the dashboard feeds.

### 2. Offline Strategy (PWA)
*   **Goal**: robust field operations.
*   **Action**:
    *   Improve `useCameraManager` to queue uploads in IndexedDB if offline.
    *   Verify Service Worker caching for static assets (fonts/maps).

---

## 💰 Cost Optimization (Firebase)

*   **Storage**: Photos accumulate indefinitely.
    *   *Action*: Enable `autoCleanupDays` logic via Cloud Functions (or the current Client-Side admin tool) to prune old data.
*   **Reads**: Minimize global `onSnapshot` listeners to reduce billing costs.

---

## 🔧 Developer Experience (DevEx)

*   **Standardization**:
    *   Enforce file naming: `PascalCase` for Components, `camelCase` for hooks/services.
    *   Strict `Role` enum usage (no magic strings).
*   **Tooling**:
    *   Add **Husky** pre-commit hooks for linting.
    *   Add Unit Tests for `geoUtils` algorithms.
