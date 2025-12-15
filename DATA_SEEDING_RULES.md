# Data Seeding Rules

This document outlines the rules and logic used by the automated seeding script (`scripts/seedFirestore.ts`) to populate the Firestore database and Firebase Storage.

## 1. User Accounts & Roles
The script creates a refined set of users with specific roles and localized details.

### Administrator
*   **Count**: 1
*   **Format**: `admin@thewarehouse.com`
*   **Name**: "System Administrator"

### Managers
*   **Count**: 2
*   **Required User**: `manager@thewarehouse.com` (Name: "Manager")
*   **Localized User**: `laila@thewarehouse.com` (Name: "Laila Al-Mansour")

### Employees (Drivers)
*   **Count**: 5
*   **Required User**: `khalil@thewarehouse.com` (Name: "Khalil Adel")
*   **Localized Users**:
    *   `ahmed@thewarehouse.com` ("Ahmed Yassin")
    *   `sara@thewarehouse.com` ("Sara Kareem")
    *   `yousef@thewarehouse.com` ("Yousef Nabil")
    *   `noor@thewarehouse.com` ("Noor Salameh")

### UID Generation
*   **Format**: Random 28-character alphanumeric string (e.g., `bayxYL7dQ0f24f4NYm8p39HVjvq2`).
*   **Restriction**: UIDs must be purely random and **MUST NOT** contain user name abbreviations, readable words, or semantic references.

### Credentials
*   **Default Password**: All users (Admins, Managers, Employees) are created with the password `Felfel7elo`.

## 2. Scheduling & Route Generation

### Date Range
*   **Window**: Latest 4 days (Today and the 3 previous days).
*   **Exclusion**: **Fridays** are strictly skipped (No work/routes generated).

### Route Frequency
*   **Volume**: **1 Route per Employee per Workday**.
*   **Density**: Routes are created for *every* employee on every valid workday (approx. 5 routes/day).

### Customer Stops
*   **Stops per Route**: Randomly assigned between **3 and 8 stops**.
*   **Selection**: Customers are randomly selected from a predefined pool of supermarkets and bakeries in Amman.

### Assignments
*   **Role Restriction**: Managers and Administrators are **NEVER** assigned routing tasks. Routes are exclusively assigned to Employees (Drivers).

## 3. Operational Logic & Data States

### "Proof of Delivery" (Images)
*   **Attachment Rate**: Approximately **40%** of delivery stops will have a "mock" proof-of-delivery image attached.
*   **Source**: Images are generated dynamically using a placeholder service with the customer's name overlayed.
*   **Storage**: Saved to Firebase Storage in `proofs/year=YYYY/month=MM/day=DD/`.

### Task Status
*   **Completion Criteria**:
 **COMPLETED** (`isCompleted: true`) and a completion timestamp is set (random time after 8:00 AM).
    *   **No Image**: The stop remains **PENDING** (or `isCompleted: false`).
*   **Route Status**:
    *   `COMPLETED`: All stops are done.
    *   `IN_PROGRESS`: Some stops are done.
    *   `PENDING`: No stops are done.

## 4. Data Cleanup & Synchronization
The script performs strict destructive cleanup before running to ensure a clean state.

*   **Destructive Actions**:
    *   **Firestore**: Deletes ALL documents in `users`, `customers`, `categories`, `routes`, `app_issues`.
    *   **Storage**: Deletes ALL files in the `proofs/` folder.
    *   **Auth Users**: **Syncs** the Firebase Auth user list with the seeding list. Any user in Firebase Auth that is *not* in the seeding script (e.g., old test users) is **DELETED**.

## 5. Other Data
*   **App Issues**: A small set of random app issues (crashes, bugs) are seeded, reported by random non-admin users.
*   **Configuration**: Sets up default Warehouse location and counters.
