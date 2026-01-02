# Optimization Roadmap

This roadmap outlines a staged approach to improving GoNow's performance, maintainability, and scalability. You can choose to proceed with each stage independently.

## 🚀 Stage 1: Instant Load (Client Performance)
**Goal**: Drastically reduce initial load time by loading components only when needed.
Currently, the app downloads the code for Charts, Maps, and Admin settings immediately on startup, even if the user is just a driver.

*   **Lazy Loading**: Implement `React.lazy()` for heavy tabs (`WarehouseView`, `Reporting`, `SystemSettings`, `RouteEditor`).
*   **Suspense UI**: Add branded loading skeletons or spinners while these tabs fetch their code.
*   **Estimated Effort**: Low.
*   **Impact**: The app opens instantly, even on 3G/4G connections.

## 🛠️ Stage 2: Clean Architecture (Maintenance)
**Goal**: Decouple data fetching from `App.tsx` to improve maintainability and testing.
Currently, `App.tsx` is over 1000 lines because it manages all data listeners directly.

*   **Service Extraction**: Move `useEffect` listeners for Users, Customers, and Routes into dedicated `Service` classes.
*   **Data Context**: Create a `GlobalStore` or `DataProvider` using simple React Context to manage state.
*   **Remove Prop Drilling**: Stop passing `users={users}` down through 5 layers of components.
*   **Estimated Effort**: Medium.
*   **Impact**: Faster development speed; significantly easier to add new features without breaking existing logic.

## 📈 Stage 3: Infinite Scale (Data Scalability)
**Goal**: Ensure the app stays fast as you grow to 10,000+ customers or routes.
Currently, the app downloads **ALL** customers and routes on startup. This works for 500 items but will crash the browser at 5,000.

*   **Pagination**: Migrate Customers and Routes to the "Paginated + Search" pattern (same as the new Manage Products section). [x]
*   **Server-Side Search**: Implement efficient search queries for customer lookup. [x]
*   **Status**: **COMPLETED**
*   **Estimated Effort**: High.
*   **Impact**: Future-proofs the application to handle unlimited data volumes without performance degradation.
