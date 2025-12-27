# Data Seeding Rules (Doha, Qatar Edition)

This document outlines the rules and logic used by the **In-App Seeding Service** (`services/clientSeedingService.ts`) found in **System Settings > Maintenance**.

## 1. Seeding Mechanism
Unlike previous versions, seeding is now triggered directly from the application UI. This ensures that the environment is instantly ready for testing without requiring terminal access.

### Customizable Parameters
Users can tune the following parameters before seeding:
*   **Target Industry**: Select between General, Auto, Pharma, or Construction.
*   **Total Customers**: Default ~110.
*   **Total Products**: Default ~55.
*   **Total Employees**: Default ~10 (Generates mock profiles).
*   **History Window**: Default 60 Days.
*   **Routes Per Employee**: Controls density for both History and Today.

## 2. Industry-Specific Contexts
The system generates data tailored to specific business verticals:

| Industry | Customer Types | Sample Products |
| :--- | :--- | :--- |
| **General** | Supermarkets, Cafes, Boutiques | Office supplies, Groceries, Electronics |
| **Automotive** | Service Centers, Workshops, Tire Centers | Engine Oil, Brake Pads, Batteries |
| **Pharma** | Hospital Pharmacies, Retail Pharmacies | Meds, Supplements, PPE |
| **Construction** | Contracting Sites, Material Yards | Cement, Steel Rebar, PVC Pipes |

## 3. User Accounts & Mock Employees

### Authentic Users (Firebase Auth)
The seeding service **does not** automatically create Firebase Auth users to avoid cluttering the primary authentication database. It relies on the users already registered in the system.

### Mock Employees (Firestore Profiles)
To support large-scale routing simulations, the service generates **Mock Employee Profiles** directly in Firestore (`users` collection).
*   **Format**: `employeeN@thewarehouse.com`
*   **Role**: `EMPLOYEE`
*   **Naming**: Managed by ID (e.g., "Employee 5").
*   **Sync**: These mocks are used as assignment targets for route generation.

## 4. Scheduling & Route Logic

### Date Range & Workdays
*   **Window**: Configurable history window (Default: 60 days).
*   **Exclusion**: **Fridays** are strictly skipped (Weekend in Qatar).

### Route Density
*   **Volume**:
    *   **Current Day (Today)**: Configurable (Default: 3 Routes per Employee).
    *   **Historic Days**: Configurable (Default: 1 Route per Employee).
*   **Assignments**: Routes are exclusively assigned to Employee roles (both real and mock).

### Customer Geography
*   **Distribution**: Randomized roughly around **Doha, Qatar** (Lat 25.15-25.35, Lng 51.40-51.60).
*   **Constraint**: No controversial brands (e.g., Carrefour, Starbucks) are included in the generator.

## 5. Operational Data States

### Proof of Delivery
*   **Attachment Rate**: ~50% of **Completed** stops in the history will have a mock image.
*   **Storage**: Saved to Firebase Storage in `proofs/year=YYYY/month=MM/`.

### Completion Rates
*   **History**: ~95% of stops are marked **COMPLETED** to provide rich reporting data.
*   **Today**: ~20% of stops are marked **COMPLETED** to simulate an active workday.

## 6. Data Cleanup
The service performs a selective wipe before seeding to ensure data integrity:
1.  **Clear Collections**: Wipe `routes`, `customers`, `app_issues`, `products`.
2.  **Clear Employees**: Deletes all profiles in the `users` collection that have the `EMPLOYEE` role. 
3.  **Preservation**: **Admins** and **Managers** are **PRESERVED** to ensure the user triggering the reseed is not logged out or deleted.
