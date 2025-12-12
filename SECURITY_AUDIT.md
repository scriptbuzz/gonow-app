# Security Audit Findings

**Date**: 2025-12-12
** Auditor**: Antigravity

## 1. Git-tracked Secrets
*   **Status**: ✅ **PASSED**
*   **Previous Issue**: `service-account.json` was detected in git index (Dec 7).
*   **Current State**: Verified `service-account.json` is not in git tracking (removed via `.gitignore` and `git rm --cached`).

## 2. Firestore Security Rules
*   **Status**: ⚠️ **REMEDIATED** (Previously Partial Fail)
*   **Issue Found**: 
    *   `todos` collection rules referenced the outdated field `assigneeId` instead of `assignedTo`. This would have blocked valid task updates by assignees.
    *   `app_status` allows unauthenticated creation (Accepted Risk: required for logging login failures).
*   **Action Taken**: Updated `firestore.rules` to use `assignedTo` for ownership validation.

## 3. Storage Security Rules
*   **Status**: ⚠️ **REMEDIATED** (Previously Fail)
*   **Issue Found**: 
    *   `delete` permission was open to ALL authenticated users. This allowed any logged-in user (including basic employees) to delete any proof or task photo.
*   **Action Taken**: Updated `storage.rules` to enforce `firestore.get()` checks, restricting deletion strictly to `MANAGER` and `ADMINISTRATOR` roles.

## 4. dependency Vulnerabilities
*   **Status**: ⚠️ **WARNING**
*   **Issue**: `npm audit` reports 4 vulnerabilities (2 Low, 2 Moderate) in `ai` and `jsondiffpatch`.
    *   *Advisory*: [GHSA-33vc-wfww-vjfv](https://github.com/advisories/GHSA-33vc-wfww-vjfv) (XSS in jsondiffpatch)
*   **Action Required**: Requires `npm audit fix --force` which introduces breaking changes to `@executeautomation/playwright-mcp-server`. Deferred until manual review of breaking changes.

## 5. Environment & Client Safety
*   **Status**: ✅ **PASSED**
*   **Check**: Client-side code uses `import.meta.env` and does not expose service account keys.
*   **Check**: Role-Based Access Control (RBAC) is enforced at the database level, not just the UI level.

## Recommendations
1.  **Monitor**: Keep an eye on the `jsondiffpatch` vulnerability.
2.  **Deploy**: Ensure the updated rules are deployed immediately to close the storage deletion loophole.
