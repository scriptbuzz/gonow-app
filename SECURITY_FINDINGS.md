# Security & Privacy Review Findings

**Date**: 2025-12-11
**Reviewer**: Antigravity (Agentic AI)

## Executive Summary
A security review was conducted on the GoNow Planner application. The review focused on Firebase Security Rules (Firestore & Storage), user authentication flows, and general project configuration. 

**Status**: ⚠️ **Mixed** (Critical issues identified and fixed; some risks remain accepted)

## 1. Critical Vulnerabilities (Fixed)
### Storage Deletion Access (High Risk)
*   **Finding**: The `storage.rules` previously allowed ANY authenticated user to `delete` any file in the `task_photos` and `proofs` buckets. This meant a generic employee account could theoretically wipe the entire organization's photo database.
*   **Fix Applied**: Updated `storage.rules` to enforce Role-Based Access Control (RBAC). Now, only users with `MANAGER` or `ADMINISTRATOR` roles (verified via Firestore lookup) can perform delete operations.
*   **Verification**: The rule uses `firestore.get()` to check the user's role document effectively gating the delete permission.

## 2. Identified Risks (Open)
### A. Route Counter Manipulation (Medium Risk)
*   **Finding**: The `config/counters` document in Firestore allows write access to any authenticated and approved user.
    *   *Reasoning*: The client-side application generates Route IDs (e.g., `241211.1`) by reading and incrementing this counter. To do this atomically, the client performs a transaction, which requires write permission.
    *   *Risk*: A malicious or compromised employee account could manually set the `dailyCount` to an arbitrary number (e.g., 0 or 9999), disrupting the ID sequence.
    *   *Mitigation*: Currently relied on application logic. A robust fix would require moving ID generation to a server-side Cloud Function or implementing complex validation rules (e.g., `new_value == old_value + 1`).
    *   *Status*: **Accepted Risk** (for now, to maintain client-side architecture).

### B. User Privacy (Low Risk)
*   **Finding**: Any approved user can read the full profile (Email, Phone, Name) of all other users in the `users` collection.
    *   *Context*: This is a team collaboration app, so visibility is expected.
    *   *Status*: **Accepted as Feature Behavior**.

### C. Unauthenticated Logs (Low Risk)
*   **Finding**: The `app_status` collection allows `create` operations from unauthenticated users (`if true`).
    *   *Reasoning*: Required to log failed login attempts where the user is not yet authenticated.
    *   *Risk*: Potential for spam/junk data insertion by public users.
    *   *Status*: **Accepted Risk** (Mitigated by non-critical nature of this data).

## 3. Configuration & Secrets
*   **Service Account Key**: A `service-account.json` file is present in the project root but is correctly listed in `.gitignore`. **Verify**: Ensure this file is NEVER added to the build bundle or committed.
*   **API Keys**: Firebase API keys are exposed in `services/firebase.ts` via `import.meta.env`. This is standard for Firebase Client SDKs (these keys are public-safe identifiers, not secrets, provided Security Rules are tight).

## Actions Taken
*   [x] Updated `storage.rules` to restrict deletions.
*   [x] Documented findings in this file.

## Recommendations
1.  **Monitor Logs**: Regularly check `app_status` for spam.
2.  **Regular Backups**: Since `delete` is powerful, ensure Firebase backups are enabled (Blaze plan feature).
3.  **Future Hardening**: Consider moving Route ID generation to a Cloud Function to remove write access to `config/counters` for employees.
