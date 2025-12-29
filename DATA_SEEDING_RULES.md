# Data Seeding Rules (Doha, Qatar Edition)

This document outlines the rules and logic used by the **In-App Seeding Service** (`services/clientSeedingService.ts`) found in **System Settings > Maintenance**.

## 1. Seeding Mechanism
The **System Settings > Maintenance** widget is the **exclusive and authoritative** method for resetting the application database. All other legacy or secondary seeding tools have been removed to ensure strict adherence to the rules outlined in this document.

Triggering a reseed ensures that the environment is instantly synchronized, wiping old state and generating a fresh, consistent dataset ready for production-grade testing.

### Customizable Parameters
Users can tune the following parameters before seeding:
*   **Target Industry**: Select between General, Auto, Pharma, or Construction.
*   **Total Customers**: Default ~45.
*   **Total Products**: Default ~55.
*   **Total Employees**: Default ~25. 
    ** Maximum Customers Per Delivery Route**: Default ~4.
*   **Total Routes**: Default ~25. 
*   **History Window**: Default 10 Days.
*   **Delivery Routes Per Employee**: Default ~10 (over whole data range).

## 2. Industry-Specific Contexts
The system generates data tailored to specific business verticals:

| Industry | Customer Types | Sample Products |
| :--- | :--- | :--- |
| **General** | Supermarkets, Cafes, Boutiques | Office supplies, Groceries, Electronics |
| **Automotive** | Service Centers, Workshops, Tire Centers | Engine Oil, Brake Pads, Batteries |
| **Pharma** | Hospital Pharmacies, Retail Pharmacies | Meds, Supplements, PPE |
| **Construction** | Contracting Sites, Material Yards | Cement, Steel Rebar, PVC Pipes |
| **Qameh AlBarakeh** | Local Bakeries, Health Shops, Grains | Local Durum, Jareesh, Wheat Bars |

## 3. Uniqueness & Variety Rules (Anti-Lazy Seeding)
The system strictly prohibits repetitive or numbered placeholders. Every generated entity must feel distinct and production-ready.

*   **No Suffixes**: Never use "Customer 1", "Product 2", or "Pen 10".
*   **Unique Names**: Every customer, product, and employee record must have a unique identifier.
*   **Realistic Composites**: Use adjective/noun pools to generate variety when base lists are exhausted.
    *   *Example*: Instead of "A4 Paper 1", generate "Premium A4 Paper" or "Eco-Friendly A4 Paper".
*   **Diverse Sources**: Use both Local (Qatari/Arabic) and International (Indian/Global) name pools for employees and businesses.

## 4. User Accounts & Seeding Strategy (Updated)

### User Creation Rule (Auth First)
**CRITICAL**: When generating users for seeding, the system **MUST** create the user in **Firebase Authentication** first.
1.  **Create Auth User**: Generate the user in Firebase Auth.
2.  **Sync to Firestore**: Create the user profile in Firestore (`users` collection) using the **same UID** from Authentication.
    *   **ID Format**: The Firestore Document ID must match the Auth UID (e.g., `gK2S62I69kjS41FlUWiNT9LKW2s9`).
    *   **Do NOT** use generated IDs like `mock-emp-1`.

### User Roles & Profiles
The `scripts/seedUsers.ts` script handles the creation of these verified accounts:
    **Password**: `Felfel7elo`  
*   **Admin**: `admin@thewarehouse.com`
*   **Manager**: `manager@thewarehouse.com`
*   **Employees**: `employee1@thewarehouse.com` to `employee25@thewarehouse.com`
    *   **Naming**: Unique names from a mix of **Qatari/Arabic** and **Indian** name pools (e.g., "Hassan Al-Sada", "Rajesh Pillai").
    *   **Uniqueness**: Names must be unique within a single reseed operation. **Do NOT** use number suffixes (e.g., "Hassan Al-Sada 2").
    *   **Role**: `EMPLOYEE`
    *   **Sync**: These real Auth-synced users are used for route assignments in the client seeder.

## 5. Scheduling & Route Logic

### Date Range & Workdays
*   **Window**: Configurable history window (Default: 10 days).


### Route Density
*   **Volume**:
    *   **Current Day (Today)**: Configurable (Default: 3 Routes per Employee).
    *   **Historic Days**: Configurable (Default: 1 Route per Employee).
*   **Assignments**: Routes are exclusively assigned to Employee roles (both real and mock).

### Customer Geography
*   **Distribution**: Randomized roughly around **Doha, Qatar** (Lat 25.15-25.35, Lng 51.40-51.60).
*   **Constraint**: No controversial brands (e.g., Carrefour, Starbucks) are included in the generator.

## 6. Operational Data States

### Proof of Delivery
*   **Attachment Rate**: ~50% of **Completed** stops in the history will have a mock image.
*   **Storage**: Saved to Firebase Storage in `proofs/year=YYYY/month=MM/`.

### Reporting Ratios (History)
The system partitions the customer base to achieve specific reporting KPIs:
*   **Delivered**: ~75% of customers will have at least one **COMPLETED** stop.
*   **Not Delivered**: ~10% of customers will be assigned to routes but have **ZERO** completed stops.
*   **No Assignment**: ~15% of customers will have **ZERO** route assignments in the period.

### Completion Rates (Per Stop)
*   **History**: ~80% of individual stops for "Delivered" customers are marked **COMPLETED**.
*   **Today**: ~20% of stops are marked **COMPLETED** to simulate an active workday.

### Route Descriptions
*   **Auto-Generation**: **DISABLED**. Route descriptions are left empty to honor the rule of not auto-generating text content. Route titles are still auto-generated for identification.

## 7. Data Cleanup & User Synchronization
The service performs a deep wipe before seeding to ensure data integrity and full synchronization between Authentication and Database:
1.  **Clear Operational Data**: Wipe `routes`, `customers`, `app_issues`, `products`.
2.  **Clear All Users (EXCEPT ADMIN)**: 
    *   **Firebase Authentication**: Deletes ALL registered users EXCEPT `admin@thewarehouse.com`.
    *   **Firestore**: Deletes ALL profiles in the `users` collection EXCEPT the admin profile.
3.  **Auth-First Recreation**:
    *   Managers and Employees are recreated freshly in Firebase Authentication.
    *   Firestore profiles are then synced using the UIDs generated by Authentication.
4.  **Preservation**: Only the **Admin** (`admin@thewarehouse.com`) is **PRESERVED** to ensure the system maintainer is not accidentally deleted during the process.
