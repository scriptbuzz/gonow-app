# Data Seeding Rules (Doha, Qatar Edition)

This document outlines the rules and logic used by the automated seeding script (`scripts/seedFirestore.ts`) to populate the Firestore database and Firebase Storage.

## 1. User Accounts & Roles
The script creates a refined set of users effectively representing a diverse delivery team in **Doha, Qatar**.

### Administrator
*   **Count**: 1
*   **Format**: `admin@thewarehouse.com`
*   **Name**: "System Administrator"

### Managers
*   **Count**: 2
*   **Required User**: `manager@thewarehouse.com` (Name: "Manager")
*   **Localized User**: `abdulla@thewarehouse.com` (Name: "Abdulla Al-Thani")

### Employees (Drivers)
*   **Count**: 5
*   **Required User**: `fahad@thewarehouse.com` (Name: "Fahad Al-Kuwari")
*   **Localized Users**:
    *   `asma@thewarehouse.com` ("Asma Al-Amri")
    *   `yousuf@thewarehouse.com` ("Yousuf Ahmed")
    *   `ramesh@thewarehouse.com` ("Ramesh Kumar")
    *   `noor@thewarehouse.com` ("Noor Al-Hassan")

### UID Generation
*   **Format**: Random 28-character alphanumeric string (e.g., `bayxYL7dQ0f24f4NYm8p39HVjvq2`).
*   **Restriction**: UIDs must be purely random and **MUST NOT** contain user name abbreviations, readable words, or semantic references.

### Credentials
*   **Default Password**: All users (Admins, Managers, Employees) are created with the password `Felfel7elo`.

## 2. Scheduling & Route Generation

### Date Range
*   **Window**: Latest **60 days** (Today and the 59 previous days).
*   **Exclusion**: **Fridays** are strictly skipped (No work/routes generated - Weekend in Qatar).

### Route Frequency
*   **Volume**:
    *   **Current Day (Today)**: **3 Routes** per Employee.
    *   **Historic Days**: **1 Route** per Employee.
*   **Density**: Routes are created for *every* employee on every valid workday.

### Customer Stops
*   **Stops per Route**: Randomly assigned between **3 and 8 stops**.
*   **Selection**: Customers are randomly selected from a pool of approximately **110 Customers**.
    *   **Core**: ~27 Real locations (Al Meera, Lulu, etc.).
    *   **Generated**: ~83 Programmatically generated businesses (Supermarkets, Electronics, Cafes) geographically distributed across Doha.
*   **Constraint**: NO controversial brands (e.g., Carrefour, Starbucks) are included.

### Assignments
*   **Role Restriction**: Managers and Administrators are **NEVER** assigned routing tasks. Routes are exclusively assigned to Employees (Drivers).

### Products
*   **Catalog**: Approximately **55-60 Products**.
*   **Composition**:
    *   **Base**: 15 Core items (Office, Groceries, Electronics).
    *   **Variations**: 40+ Generated variations (e.g., "Economy A4 Paper", "Bulk Wireless Mouse") with varied pricing and stock.

## 3. Operational Logic & Data States

### "Proof of Delivery" (Images)
*   **Attachment Rate**: ~50% of **Completed** stops will have a mock image.
*   **Source**: Images are generated dynamically using a placeholder service.
*   **Storage**: Saved to Firebase Storage in `proofs/year=YYYY/month=MM/day=DD/`.

### Task Status (Completion Rates)
*   **Historic Days (Past 1-60 days)**:
    *   **Completion Rate**: ~90% of stops are marked **COMPLETED**.
    *   **Context**: Simulates a history of successfully completed work.
*   **Current Day (Today)**:
    *   **Completion Rate**: ~20% of stops are marked **COMPLETED**.
    *   **Context**: Simulates work currently in progress.
*   **Route Status**:
    *   `COMPLETED`: All stops are done.
    *   `PENDING`: One or more stops are pending.

## 4. Data Cleanup & Synchronization
The script performs strict destructive cleanup before running to ensure a clean state.

*   **Destructive Actions**:
    *   **Firestore**: Deletes ALL documents in `users`, `customers`, `categories`, `routes`, `app_issues`.
    *   **Storage**: Deletes ALL files in the `proofs/` folder.
    *   **Auth Users**: **Syncs** the Firebase Auth user list with the seeding list. Any user in Firebase Auth that is *not* in the seeding list is **DELETED**.

## 5. Other Data
*   **App Issues**: A small set of random app issues (crashes, bugs) are seeded.
*   **Configuration**: 
    *   **Warehouse**: Doha Industrial Area (Lat: 25.1670, Lng: 51.4390).
