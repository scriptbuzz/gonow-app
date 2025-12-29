# GoNow App - Project Tracker

**Last Updated:** 2025-12-29 11:45 AM (Asia/Doha) | **Version:** v0.1.660

## UI/UX Standards & Guidelines

### 1. Design System & Tokens
*   **Brand Identity**: Use semantic `brand` tokens for all primary UI elements.
    *   `bg-brand` / `text-brand`: Primary action color (Indigo-600 baseline).
    *   `hover:bg-brand-hover`: Darker shade for interaction.
    *   `focus:ring-brand/20` / `focus:border-brand-hover`: Standardized focus states.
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

### Recent Updates (v0.1.660)
- **Centralized UI Branding & Design System**:
    - **Design Tokens**: Implemented a comprehensive design token system using CSS variables in `index.css` and Tailwind configuration for colors, spacing, and typography.
    - **Brand Identity**: Replaced all hardcoded `indigo-600` and `indigo-700` colors with semantic `brand` tokens (`bg-brand`, `text-brand`, `brand-hover`), creating a cohesive premium look.
    - **Responsive Layouts**: Standardized page containers with a unified `.page-container` class, providing consistent margins and padding that adapt intelligently across all devices.
    - **Component Refactoring**: Successfully refactored `RouteEditor`, `AppHeader`, `Sidebar`, and all system modals (`User`, `Customer`, `Confirmation`, `Help`) to leverage the new centralized styling.
    - **Premium Polishing**: Enhanced component focus states (`brand/20`), shadows, and micro-animations to improve User Experience and visual quality.
    - **Report Overhaul**: Modernized all analysis reports (Visit Status, Performance, Volume) to ensure charts and data tables align with the new brand aesthetics.


### Recent Updates (v0.1.634)
- **UI & UX Refinements**:
    - **Renamed Primary Actions**: Updated the main calendar action button from "+ New Task" to "+ Delivery Route" for better clarity and alignment with the app's business domain.
    - **Localized Labels**: Standardized "Delivery Route" across both English and Arabic translations.
    - **Help & About Updates**: Updated the documentation and "About" page to reflect current versioning and latest feature sets.

- **Warehouse & Data Seeding Enhancements**:
    - **Accurate Volume Reporting**: Updated `WarehouseView` to calculate "Total Units" (sum of all item quantities) instead of just distinct line items, providing better visibility for picking operations.
    - **Realistic Data Seeding**: Enhanced the server-side reseed logic to generate random product quantities (2-4 items per stop) and randomized stock availability (15% out-of-stock probability).
    - **Mandatory User Continuity**: Guaranteed the creation of "Khalil Adel" (`khalil@thewarehouse.com`) during data reseeds to maintain test script consistency.
    - **Bug Fix: Unassigned Routes**: Resolved a synchronization issue where newly reseeded routes appeared as "Unassigned" by forcing a team-list refresh immediately following data generation.

### Recent Updates (v0.1.622)
- **Bug Fixes & Refinement**:
    - **RouteEditor Customer Resolution**: Fixed a critical "Unknown Customer" issue when creating new routes from the customer list. The editor now correctly resolves and caches missing customer data upon initialization.
    - **Stop Addition Logic**: Corrected the manual stop addition handler to support full customer objects, ensuring immediate name resolution without redundant network calls.
    - **Content Logic**: Removed auto-generation of route descriptions to prevent unwanted overwriting of user input.
    - **Documentation**: Updated Help and About sections to accurately reflect current features (removed AI Assist references).

### Recent Updates (v0.1.621)
- **Major UI Modularization & Refactoring**:
    - **App Structure**: Fully refactored `App.tsx` by extracting navigation into `Sidebar` and filtering/navigation controls into `AppHeader`. Centralized global state in a custom `useAppState` hook.
    - **Route Editor**: Decomposed the massive `RouteEditor.tsx` (~1300 lines) into smaller, focused components: `RouteEditorHeader`, `RouteEditorForm`, `RouteMapContainer`, and `DestinationItem`.
    - **Performance Hooks**: Implemented specialized hooks for logic-heavy features: `useCameraManager` for proof-of-delivery photos and `useRouteOptimization` for geospatial path calculations.
    - **Maintainability**: Reduced root component complexity by over 70%, improving code readability and accelerating future feature delivery.
    - **Stability**: Verified all changes with 75 passed unit tests and a zero-error production build.

### Recent Updates (v0.1.594)
- **Warehouse Loading Plan Improvements**:
    - **PDF Pagination**: Fixed a critical issue where long loading plans were cut off. The system now supports multi-page PDF generation for large manifests.
    - **Clean Print Layout**: Removed UI "widget" styling (shadows, card borders) from the PDF export to provide a clean, document-style loading slip while retaining all data.
    - **Route Numbering Fix**: Standardized Route ID display in the list view and PDF filename to match the Calendar view format (e.g., `Route-123.pdf`), replacing internal IDs.
    - **Deployment**: Successfully deployed version v0.1.594.

### Recent Updates (v0.1.586)
- **UI & Navigation Refinements**:
    - **Reports Menu**: Consolidated "Delivery" and "Warehouse" reports into a nested "Reports" dropdown menu in the sidebar for better organization.
    - **Product Catalog**: Cleaned up the list view by removing generic icons.
    - **Warehouse View**: Simplified the interface by removing the redundant "Refresh" button.
    - **Manage Delivery**: Fixed mobile responsive issues where long titles were truncated.
    - **Auto-Version**: Enforced automatic version incrementing on deployment.

### Recent Updates (v0.1.585)
- **Comprehensive Audit Remediation & Mobile-First Polish**:
    - **Security Hardening**: Restored strict Firestore/Storage rules and deployed missing composite indexes.
    - **Mobile-First Layouts**: Implemented responsive stacked layouts for Report lists (`CustomerDeliveryVolume`) and Summary Cards (`VisitStatus`), fixing overflow issues on small screens.
    - **UI Unification**: Applied "Glass" design system to `Reporting` and `AppStatus` dashboards; standardized `WarehouseView` typography and mobile touch targets.
    - **Environment**: Synced Firebase CLI and project configuration.
    - **Universal Date Input**: Upgraded basic HTML date pickers to a custom icon-driven design in `App.tsx` filters.

### Recent Updates (v0.1.583)
- **Uniform Sorting Widgets**: Standardized all sorting and filter dropdowns across the application (Customer Management, Product Management, User Management, and Reporting) to use a consistent, premium "icon-inside" design.
- **Improved UI Consistency**: Replaced legacy buttons and inconsistent select styles with elegant, unified dropdown controls featuring `ArrowUpDown` and `ChevronDown` icons.

### Recent Updates (v0.1.582)
- **Sorting Fix**: Standardized name sorting across all reports and management screens (Customer History, Delivery Volume, Customer Management, Product Management, Warehouse View).
- **Locale-Awareness**: Implemented `localeCompare` with the active app language (`i18n.language`) to ensure correct alphabetical ordering for mixed English and Arabic data.
- **Robustness**: Added string trimming and null-safety to sorting logic to prevent inconsistent ordering from whitespace or missing data.

### Recent Updates (v0.1.581)
- **Removed PWA**: Completely removed Progressive Web App (PWA) functionality, including service workers, manifests, and offline caching, to revert to a standard web application model.
- **Cleanup**: Deleted PWA-specific assets and dependencies.

### Recent Updates (v0.1.580)
- **Documentation Overhaul**: Updated "Help" and "About" sections in both English and Arabic.
- **Localized About Page**: Fully localized the "About GoNow" page with detailed feature highlights and version tracking for all supported languages.
- **UI & UX Polish**: Documented the shift to unified short IDs (#ID) in calendar views and emphasized High Performance/Decentralized reports in help resources.
- **Smart Pagination**: Updated documentation to highlight the new 'Load More' buttons that display remaining record counts.

### Recent Updates (v0.1.579)
- **Product Catalog Counter**: Added a total product counter badge to the Product Management header, providing visibility into the total number of items in the catalog.

### Recent Updates (v0.1.578)
- **Fix: Incorrect Page Heading**: Fixed a bug in the main header where clicking calendar entries (opening Route Editor) would display "Reports" instead of "Delivery Routes".

### Recent Updates (v0.1.577)
- **UI Simplification**: Shortened route display titles in Month and Week views from "Rt#ID" to simply "#ID" to maximize horizontal space and reduce visual clutter.

### Recent Updates (v0.1.576)
- **Deployment**: Finalized and deployed version v0.1.576.

### Recent Updates (v0.1.575)
- **Enhanced Pagination Visibility**: Updated "Load More" buttons in Customer Management, Product Management, and Calendar views to display the exact number of remaining items (e.g., "Load More (45 remaining)").
- **Localized Pagination**: Added `loadMore` and `remaining` translation keys to English and Arabic locales for UI consistency.
- **Product Aggregation**: Added `getTotalCount` to `ProductService` to support remaining count calculations in the Product Catalog.

### Recent Updates (v0.1.574)
- **Fix: Blank Reports Resolved**: Resolved the issue where all reports were blank. This was due to the "Infinite Scale" strategy where global data context subscriptions were disabled.
- **Decentralized Reporting**: `Reporting.tsx` now fetches its own data (customers and routes) on-demand based on filters.
- **UX Polishing**: Added a loading spinner to reports and defaulted the initial view to "This Month" for immediate data visibility.

### Recent Updates (v0.1.573)
- **Data Seeding Overhaul**:
  - **In-App Seeding**: Fully replaced the `seedFirestore.ts` script with `clientSeedingService.ts` integrated directly into **System Settings > Maintenance**.
  - **Customizable Parameters**: Added UI controls for user-defined customer counts, product counts, and historical route density.
  - **Industry Verticals**: Implemented specialized seeding data for **Auto (Car Parts)**, **Pharmaceuticals (Meds)**, and **Construction (Building Materials)**.
  - **Mock Employees**: Implemented automatic creation of mock Firestore employee profiles to support large-scale routing simulations without Auth user dependencies.
- **Reporting & Data Accuracy**:
  - **Timestamp Precision**: Fixed `completedAt` generation for seeded historical routes, ensuring past period reports (Customer Volume, Performance) display accurate data.
  - **Report Rendering**: Enhanced `CustomerDeliveryVolumeReport` to robustly handle both JS Date and Firestore Timestamp objects.
- **Infrastructure & Maintenance**:
  - **Storage Cleanup**: Added recursive storage deletion for monthly photo archives.
  - **Build Stabilized**: Resolved `functions.predeploy` issues by using local path binary for `tsc`.
  - **Deployment**: Successfully deployed to Firebase Hosting.

### Recent Updates (v0.1.561)
- **Deployment**:
  - **Version Bump**: Incremented version to v0.1.561.
  - **Status**: Successfully deployed to Firebase Hosting.
- **Calendar Performance**:
  - **Lite Mode**: Implemented `getRoutesLiteByDateRange` to optimize Month View performance by fetching only essential route data.
  - **Day View**: Updated to display the associated "Driver" (Assignee) instead of the "Created By" user for better operational clarity.
  - **Responsiveness**: Enhanced Week View with a Kanban-style layout for desktop and stacked list for mobile.
- **Data Management**:
  - **Seeding**: Expanded generator to create ~110 realistic customers and 800+ routes, while reducing storage usage by limiting proof images to 5% of routes.
  - **Customer Count**: Added real-time total customer count to the "Manage Delivery" header.
- **Quality Assurance**:
  - **Unit Tests**: Updated `CustomerManagement` tests to mock new aggregation methods (`getTotalCount`).
  - **Seeding Fixes**: Resolved issues with undefined phone numbers causing user sync failures.

### Recent Updates (v0.1.546)
- **Bug Fixes**:
  - **Desktop UI**: Resolved an issue where the "Filter" dropdown in the main header was clipped by its container. It now correctly overlays content, ensuring full usability of status and date range filters on desktop screens.
- **Maintenance**: Incremented version to v0.1.546.

### Recent Updates (v0.1.545)
- **Quality Assurance (E2E Expansion)**:
  - **CRUD Testing**: Expanded End-to-End test suites for `Customer`, `Product`, and `Team` management to include full Create, Read, Update, and Delete lifecycles.
  - **Robustness**: Enhanced test stability with better selectors, visibility checks (scrollIntoView), and handling of custom confirmation modals.
  - **Visual Verification**: Added visual delays to E2E tests for clearer headed-mode observation.
- **Documentation**:
  - Updated help resources to reflect new filtering capabilities in the Product Catalog.

### Recent Updates (v0.1.544)
- **Deployment**: Successful deployment to Firebase Hosting.
- **Mobile UI Polish**:
  - Optimized header buttons (Help, Language) with increased touch padding and larger icons.
  - Implemented breadcrumb truncation for "Reporting" and "App Status" views to prevent title overflow.
  - Refined `CustomerModal` header padding and mobile layout for a more compact yet breathable design.
  - Maintenance: Incremented version to v0.1.544.

### Recent Updates (v0.1.543)
- **Deployment**: Successful deployment to Firebase Hosting.
- **Mobile UI Audit**: 
  - Fixed global horizontal overflow in the App Header.
  - Implemented automatic 'Day View' fallback for mobile devices.
- **Maintenance**: Incremented version to v0.1.543.

### Recent Updates (v0.1.542)
- **Mobile Experience**: Optimized `RouteEditor` destination layout for small screens.
- **Maintenance**: Fixed `CustomerModal` test pollution and bumped version to v0.1.542.

### Recent Updates (v0.1.539)
- **Deployment**:
  - **Version Bump**: Incremented version to v0.1.539.
  - **Status**: Successfully deployed to Firebase Hosting.
- **Mobile Experience**:
  - **UI Polish**: Optimized Route Editor for mobile (compact layout, hidden labels).
  - **Gestures**: Removed complex swipe gestures for better stability.
- **Navigation**:
  - **Reordering**: Moved "Reports" menu item to follow "Product Catalog".

### Recent Updates (v0.1.532)
- **Deployment**:
  - **Version Bump**: Incremented version to v0.1.532.
  - **Status**: Successfully deployed to Firebase Hosting.
- **Optimization Stage 3 (Infinite Scale)**:
  - **Pagination & Search**: Implemented server-side pagination and search for `Customers` and `Routes`.
  - **Infinite Scroll/Load More**: Added "Load More" capability to customer lists.
  - **Async Select**: Replaced large dropdowns with async search in `RouteEditor`.
  - **Performance**: Disabled global listeners for customers and routes to reduce initial payload.
  - **Calendar**: Updated `CalendarView` to fetch routes dynamically by date range.

### Recent Updates (v0.1.531)
- **Deployment**:
  - **Version Bump**: Incremented version to v0.1.531.
  - **Status**: Successfully deployed to Firebase Hosting.
- **Optimization Stage 2 (Clean Architecture)**:
  - **Data Context**: Implemented `DataProvider` to centralized real-time data subscriptions.
  - **Refactoring**: Decoupled `App.tsx` from direct data fetching, significantly simplifying the root component.
  - **Stability**: Verified data flow integrity with integration tests.

### Recent Updates (v0.1.530)
- **Deployment**:
  - **Version Bump**: Incremented version to v0.1.530.
  - **Status**: Successfully deployed to Firebase Hosting.
- **Optimization Stage 1 (Instant Load)**:
  - **Lazy Loading**: Implemented `React.lazy()` for `WarehouseView` and `ProductManagement`.
  - **Code Splitting**: Verified significant reduction in initial bundle size by splitting heavy components into separate chunks (~14kB & ~17kB).
  - **UX Improvement**: Moved `Suspense` boundary to allow Sidebar/Header availability during navigation.
- **Security Hardening**:
  - **Firestore Rules**: Enforced schema validation for Products (Price >= 0, quantity, etc.).

### Recent Updates (v0.1.529)
- **Deployment**:
  - **Version Bump**: Incremented version to v0.1.529.
  - **Status**: Successfully deployed to Firebase Hosting.
- **Product Catalog**:
  - **Scalability**: Implemented Hybrid Server-Side Search + Infinite Scroll Pagination for Products.
  - **Performance**: Optimized load times for large product datasets (50+ items).
- **Quality Assurance**:
  - **Test Coverage**: Achieved high test coverage for critical paths (`ProductService`, `ProductManagement`, `WarehouseView`, Modals).
  - **Security**: Conducted comprehensive Security Audit (findings in `SECURITY_AUDIT.md`).
- **Next Steps**:
  - **Roadmap**: See `optimization_roadmap.md` for the planned 3-Stage Optimization Plan (Instant Load, Clean Architecture, Infinite Scale).

### Recent Updates (v0.1.522)
- **Deployment**:
  - **Version Bump**: Incremented version to v0.1.522.
  - **Status**: Successfully deployed to Firebase Hosting.
- **Data Safety (Unsaved Changes)**:
  - **Global Guardrails**: Implemented widespread confirmation prompts across all major forms (`ProductManagement`, `CustomerManagement`, `RouteEditor`, `SystemSettings`) to prevent accidental data loss.
  - **Modal Logic**: Enhanced `CustomerModal` and `UserModal` to internally track dirty state and block closure if unsaved changes exist.

### Recent Updates (v0.1.521)
- **Deployment**:
  - **Version Bump**: Incremented version to v0.1.521.
  - **Status**: Successfully deployed to Firebase Hosting.
- **Mobile Responsiveness**:
  - **Unified Layout**: Standardized content padding (`p-4 md:p-6`) across all major views (`Calendar`, `Reporting`, `About`, `Settings`, `Warehouse`, `Products`) for consistent spacing.
  - **Edge-to-Edge Views**: Optimized `RouteEditor` for full-width mobile experience (`p-0`) to maximize map/form visibility.
  - **Widget Fixes**: Constrained `Toast` notification width and optimized table/card typography to prevent horizontal overflow on small screens.
- **Inventory Management**:
  - **Auto-Deduction**: Implemented logic to automatically decrement product inventory when items are assigned to a route.
  - **Smart Adjustments**: Updates inventory on route edits (increment/decrement based on quantity diffs).
  - **Negative Stock**: Enabled support for negative inventory quantities to allow overselling.

### Recent Updates (v0.1.520)
- **Deployment**:
  - **Version Bump**: Incremented version to v0.1.520.
  - **Status**: Successfully deployed to Firebase Hosting.
- **Maintenance**:
  - **Synchronization**: Aligned project status with package versioning to resolve drift.

### Recent Updates (v0.1.513)
- **Deployment**:
  - **Version Bump**: Incremented version to v0.1.513.
  - **Status**: Successfully deployed to Firebase Hosting.
- **UI Consistency**: Standardized page headers in **Product Management**, **Warehouse**, and **App Status** to use the unified `PageHeader` component.

### Recent Updates (v0.1.512)
- **Deployment**:
  - **Version Bump**: Incremented version to v0.1.512.
  - **Deployment**: Successfully deployed to Firebase Hosting.
- **Reporting Improvements**:
  - **Print CSS**: Implemented comprehensive `@media print` styles to hide UI widgets (sidebar, buttons, filters) and scale content for proper A4 output.
  - **Context**: Added print-only date range summaries so printed reports retain context while hiding interactive date pickers.

### Recent Updates (v0.1.511)
- **Deployment**:
  - **Version Bump**: Incremented version to v0.1.511.
  - **Deployment**: Successfully deployed to Firebase Hosting.
- **Reporting & Exports**:
  - **Global Print Support**: Added native browser "Print" capability to all analysis reports (Visit Status, History, Performance, etc.).
  - **Warehouse Slips**: Improved generated PDF filenames to use the Route Title (e.g., `loading-slip-Route-#123.pdf`) instead of internal IDs for better file management.


### Recent Updates (v0.1.510)
- **Deployment**:
  - **Version Bump**: Incremented version to v0.1.510.
  - **Deployment**: Successfully deployed to Firebase Hosting.
- **Reporting Improvements**:
  - **Warehouse Loading Slips**: Implemented PDF generation for "Loading Slips" in the Warehouse module using `html2canvas` and `jsPDF`.
  - **UX**: Replaced "Print" with "Download Loading Slip" to provide a consistent export experience matching other reports.


### Recent Updates (v0.1.509)
- **Deployment**:
  - **Version Bump**: Incremented version to v0.1.509.
  - **Deployment**: Successfully deployed to Firebase Hosting.
- **Data Seeding**:
  - **Expanded Product Data**: Updated seeding scripts (`clientSeedingService.ts` & `seedFirestore.ts`) with 22 distinct products across 6 categories (Office, Electronics, Grocery, Packaging, Supplies, Furniture).
  - **Test Scenarios**: Included products with 'Out of Stock' status and zero quantity to validate filtering logic.

### Recent Updates (v0.1.508)
- **Deployment**:
  - **Version Bump**: Incremented version to v0.1.508.
  - **Deployment**: Successfully deployed to Firebase Hosting.
- **Product Catalog- **Inventory Management**:
  - Real-time product catalog.
  - Automatic inventory deduction when products are assigned to delivery routes.
  - Smart handling of quantity changes (increment/decrement) during route editing.
  - Support for negative inventory quantities (overselling allowed).
  - Visualization of Stock Status (In Stock / Out of Stock).
  - **Sorting**: Implemented sorting by Name (A-Z/Z-A), Price, and Quantity.
  - **Search**: Added real-time text search for Product Name and SKU.
  - **UI**: Added a responsive filter bar with Lucide icons (`Search`, `Filter`, `ArrowUpDown`).


### Recent Updates (v0.1.507)
- **Deployment**:
  - **Version Bump**: Incremented version to v0.1.507.
  - **Deployment**: Successfully deployed to Firebase Hosting.
- **Navigation Restructure**:
  - **Flattened Hierarchy**: Promoted "Product Catalog", "Warehouse", and "Reports" to top-level sidebar items for faster access.
  - **Removed Grouping**: Removed the "Inventory" nested menu to simplify navigation flow.
  - **Warehouse**: Established "Warehouse" as a primary module alongside Team and Customers.


### Recent Updates (v0.1.499)
- **Deployment**:
  - **Version Bump**: Incremented version to v0.1.499.
  - **Deployment**: Successfully deployed to Firebase Hosting.
- **Route Management**:
  - **Route Creator Tracking**: Added `createdBy` tracking to all Routes. The system now logs which user created a route.
  - **Day View Update**: Replaced the "Assigned To" column with "Created By" in the Calendar Day View list to provide better visibility into route origin.
  - **Flexible Assignment**: Removed role-based restrictions on route creation. Employees can now create and assign routes to others.
  - **Editor UX**: `RouteEditor` now enforces selecting an Assignee (defaulting to empty/prompt) instead of auto-assigning to avoid ambiguity.
- **Seeding & Data**:
  - **Seeding Consistency**: Updated `scripts/seedFirestore.ts` and `services/clientSeedingService.ts` to include valid `createdBy` references (using a Manager's ID) for seeded routes.
  - **Localization**: Added missing localization keys for valid "Created By" labels.

### Recent Updates (v0.1.488)
- **Deployment**:
  - **Version Bump**: Incremented version to v0.1.488.
  - **Deployment**: Successfully deployed to Firebase Hosting.
- **Quality Assurance**:
  - **Unit Tests**: Fixed `RouteService` tests to align with Firestore mocking requirements.
  - **E2E Tests**: Added `warehouse-products.spec.ts` for comprehensive Warehouse & Product flow testing.
  - **Selectors**: accessibility-first selector updates for better test stability.

### Recent Updates (v0.1.487)
- **Deployment**:
  - **Version Bump**: Incremented version to v0.1.487.
  - **Deployment**: Successfully deployed to Firebase Hosting.
- **Warehouse & Navigation Refinement (v0.1.486)**:
  - **Navigation**:
    - **Inventory Menu**: Created a new collapsible "Inventory" sidebar menu grouping "Products" and "Warehouse".
    - **State**: Added persistence for the menu's collapsed/expanded state.
  - **Warehouse View**:
    - **Assignee Names**: Fixed "Loading Plan" to display actual user names instead of IDs or placeholders using a propagated `users` prop.
    - **Inventory Status**: Added real-time quantity display to the inventory table.
  - **Product Management**:
    - **Quantity Field**: Fully integrated `quantity` into the `Product` schema, forms, and display cards.
    - **Seeding**: Updated seeding scripts to include random stock quantities.
  - **Localization**:
    - **Inventory Keys**: Added and translated new navigation items (`nav.inventory`).
    - **Arabic Support**: Completed Arabic translations for the Product Catalog module.

### Recent Updates (v0.1.485)
- **Warehouse Enhancements**:
  - **Tabbed Interface**: Implemented Picking Manifest, Loading Plan, and Inventory Status tabs in `WarehouseView.tsx`.
  - **Loading Plan**: Added per-route item consolidation view for loading bay operations.
  - **Inventory Status**: Added real-time stock status overview (In/Out of Stock).
  - **Localization**: Fully translated warehouse features into Arabic and English.
- **Route Page Refactor**:
  - **UI/UX Overhaul**: Refactored "Delivery Route" view from a modal popup to a dedicated **Route Editor Page** (`RouteEditor.tsx`) for a seamless, full-screen experience.
  - **Navigation**: Updated `App.tsx` routing to support the new `ROUTE_EDITOR` view, replacing sidebar and header logic accordingly.
  - **Architecture**: Restored and validated `RouteService.ts` to ensuring robust handling of Route IDs (Atomic Counters) and Delivery Configurations.
  - **Cleanup**: Removed deprecated `RouteModal` component and simplified App state management.
- **Product Catalog Fixes**:
  - Validated and updated Firestore Security Rules to allow product reading for all users (fixing "Permission Denied" errors).
  - Implemented full localization for Product Catalog, Warehouse Manifest, and Packing List in both English and Arabic.
  - Added new sidebar navigation keys to translations.
- **Product Management Integration**:
  - Full CRUD capabilities for products.
  - "Warehouse View" for aggregated picking lists.
  - "Packing List" verification in Driver View.
  - Global seeding integration.

## Recent Updates (Dec 22, 2025) - Product & Inventory Integration
- **Product Integration (Phase 2 & 3 Completed)**:
    - **Warehouse View**: Implemented a dedicated **Warehouse Manifest** dashboard (`components/WarehouseView.tsx`).
        - Aggregates all products needed for a specific day's routes.
        - Displays total quantities and unit count needed for picking.
        - Includes print functionality for physical checklists.
    - **Driver Verification**:
        - Updated `RouteModal` to allow drivers/assignees to interactively **Verify** items on the packing list.
        - Added green checkmark/visual feedback for verified items.
    - **Global Seeding**:
        - Integrated product data (`PRODUCTS` constant) into both server-side (`seedFirestore.ts`) and client-side (`clientSeedingService.ts`) seeding scripts.
        - Ensured consistent product data availability for demos.
    - **UI/Navigation**:
        - Added **Warehouse** and **Products** to the main sidebar (Manager restricted).
        - Updated App routing to include the new Warehouse view.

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
