# Data Seeding Rules (Multi-City Edition)

This document outlines the rules and logic used by the **In-App Seeding Service** (`services/clientSeedingService.ts`) and the Cloud Function (`functions/src/reseed.ts`).

## 1. Seeding Mechanism
The **System Settings > Maintenance** widget is the authoritative method for resetting the application database. It allows for:
1.  **Instant Synchronization**: Wiping old state and generating a fresh dataset.
2.  **Persistence**: Saving preferred seeding configurations to Firestore for future use.
3.  **Multi-Location Support**: Automatically adapting data to selected geographical contexts.
4.  **Multi-Tenant/Organization Support**: All customer related info such as users, products, routes, teams, fleet, etc. must be associated with a tenant/org.
5.  **Root User Access**: Only the Root User (Super Admin) can access the data seeding feature in the SaaS Admin Console.

### Customizable Parameters
Users can tune and **save** the following parameters:
*   **Target Location**: Select from Dubai (UAE), Amman (Jordan), Doha (Qatar), or Riyadh (KSA).
*   **Target Industry**: Select between General, Auto, Pharma, Construction, or Qameh.
*   **Total Customers**: Configurable (Default: 10).
-   **Routes Per Employee/Day**: Configurable (Default: 1).
-   **Customers Per Route (Max)**: Configurable (Default: 5). Controls density.
-   **History Window**: Configurable (Default: 510 days).

## 2. Location Intelligence
The system automatically updates the environment based on the selected **Target Location**.

| Function | Dubai, UAE | Amman, Jordan | Doha, Qatar | Riyadh, KSA |
| :--- | :--- | :--- | :--- | :--- |
| **Warehouse** | Jebel Ali Logistics Center | Amman Distribution Hub | Doha Industrial Phase 1 | Riyadh Central Distribution |
| **Coordinates** | Lat 25.05-25.30 | Lat 31.90-32.05 | Lat 25.20-25.40 | Lat 24.60-24.85 |
| **Phone Prefix** | +9715... | +9627... | +974... | +9665... |
| **Base Customers** | Spinneys, Waitrose | Cozmo, Safeway | Al Meera, LuLu | Panda, Tamimi |

**Note**: Changing the city will automatically update the **Warehouse Location** in the global system settings.

## 3. Industry-Specific Contexts
The system generates data tailored to specific business verticals:

| Industry | Customer Types | Sample Products |
| :--- | :--- | :--- |
| **General** | Supermarkets, Cafes | Office supplies, Groceries |
| **Automotive** | Service Centers, Workshops | Engine Oil, Brake Pads |
| **Pharma** | Pharmacies, Clinics | Meds, Supplements |
| **Construction** | Contracting Sites | Cement, Rebar |
| **Qameh** | Local Bakeries | Local Grains, Flour |

## 4. User Accounts & Seeding Strategy
**CRITICAL**: User creation follows a strict Auth-First pattern logic.

### Multi-Tenant User Structure
The seeding process creates specific users for each generated tenant to allow for isolated testing:

*   **Root User**: `root@gonow.sys` (Global Super Admin) **NEVER REMOVE**
*   **Tenant A (Fast Logistics)**:
    *   `admin@fast.log`
    *   `manager@fast.log`
    *   `test@fast-log.com`
*   **Tenant B (Slow Movers)**:
    *   `admin@slow.move`
    *   `manager@slow.move`
    *   `test@slow-move.com`

### Name Generation
*   **Pools**: Uses a mix of Arabic and International names (e.g., "Hassan Al-Sada", "Rajesh Pillai").
*   **Uniqueness**: No number suffixes. Names are randomized per seed.

## 5. Operational Data States

### Proof of Delivery
*   **Attachment Rate**: ~50% of **Completed** stops in the history will have a mock image.
*   **Storage**: Saved to Firebase Storage in `proofs/year=YYYY/month=MM/`.

### Separation Rules (Overlap Prevention)
*   **Warehouse Buffer**: All randomly generated customer coordinates are enforced to be at least **0.5 km (500 meters)** away from the city's central distribution point (Warehouse). This prevents map pin collisions.
*   **Base Data**: Hardcoded base customers (e.g., Cozmo in Amman) are offset to ensure they do not overlap exactly with the warehouse.

### Reporting Ratios (History)
The system partitions the customer base to achieve specific reporting KPIs:
*   **Delivered**: ~75% of customers will have at least one **COMPLETED** stop.
*   **Not Delivered**: ~10% of customers will be assigned to routes but have **ZERO** completed stops.
*   **No Assignment**: ~15% of customers will have **ZERO** route assignments.

### Route Descriptions
*   **Auto-Generation**: **DISABLED**. Route descriptions are left empty.

## 6. Data Consistency & Richness Guidelines
To ensure high-fidelity simulation, the seeding engine must adhere to the following data quality rules:

### A. Referential Integrity (Multi-Tenancy)
*   **Strict Isolation**: Every entity (Customer, Product, Vehicle, Route, Issue) MUST have a valid `tenantId`.
*   **Cross-Pollination Prevention**: A Tenant A user must NEVER appear in Tenant B's routes or customer lists.
*   **Orphan Prevention**: Deleting a tenant must cascade (conceptually) or the seed script must simply wipe ALL collections before reseeding to allow for a clean slate.

### B. Temporal Consistency (Time-Travel Logic)
*   **Logical Chronology**:
    *   `Customer Created` < `Order Placed` < `Route Asigned` < `Delivery Completed`.
*   **Business Hours**: Generated events should cluster around 08:00 - 17:00 local time, avoiding unrealistic midnight deliveries unless configured for 24/7 ops.
*   **Weekend Logic**: Depending on the `Target Location`, weekend gaps should be respected (e.g., Friday/Saturday in GCC vs Saturday/Sunday elsewhere), though for simplicity we currently treat all days as operational or skip strictly Friday.

### C. Data Richness (Variety)
*   **Address Fuzzing**: Do not stack all points on the same lat/lng. Use a random jitter (approx +/- 0.005 degrees) around the city center or designated zones.
*   **Status Variety**: Ensure a mix of `PENDING`, `IN_PROGRESS`, `COMPLETED`, `FAILED`, and `CANCELLED` statuses for routes and tasks to test UI filtering states.
*   **Failure Reasons**: For `FAILED` stops, randomly assign reasons like "Customer Unavailable", "Wrong Address", or "Payment Refused".

### D. Inventory & Product Logic
*   **Stock Levels**: Randomize `InStock` status (e.g., 90% in stock, 10% out of stock) to test inventory warning UI.
*   **Price Variability**: Products should have realistic price ranges per industry (e.g., Auto parts: $50-$500, Grocery: $2-$50).
