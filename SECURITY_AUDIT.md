# Security Audit Findings

**Date**: 2025-12-25

## 1. Git-tracked Secrets
*   **Status**: ✅ **PASSED**
*   **Check**: Verified `service-account.json` is not in git tracking.
*   **Check**: `scripts/seedFirestore.ts` loads secrets from file, does not hardcode them.

## 2. Firestore Security Rules
*   **Status**: ✅ **PASSED** (With Recommendations)
*   **Check**:
    *   `users`, `customers`, `routes` have strong Role-Based Access Control (RBAC).
    *   `products` collection (New) is restricted to `MANAGER` for writes, Approved users for read.
    *   **Recommendation**: Add schema validation for `products` (e.g., ensure `price` is a number, `quantity` >= 0) to prevent data integrity issues.

## 3. Storage Security Rules
*   **Status**: ✅ **PASSED**
*   **Check**:
    *   `delete` permission restricted to `MANAGER` and `ADMINISTRATOR`.
    *   File uploads restricted to Images < 5MB.
    *   Hive-partitioning structure (`proofs/year=...`) is enforced.
*   **Previous Remediation Verified**: The loophole allowing employee deletion was closed on Dec 12.

## 4. Dependency Vulnerabilities
*   **Status**: ⚠️ **WARNING (Low Risk)**
*   **Issue**: `npm audit` reports 4 vulnerabilities (2 Low, 2 Moderate) in `jsondiffpatch` and `ai`.
    *   **Context**: These are sub-dependencies of `@executeautomation/playwright-mcp-server`, which is a `devDependency`.
    *   **Impact**: These libraries are **NOT** included in the production build (`npm run build`). The risk to the deployed application is negligible.
*   **Action**: Monitor for updates to the dev-tooling packages.

## 5. Client-Side Security
*   **Status**: ✅ **PASSED**
*   **Check**: No usage of `dangerouslySetInnerHTML`.
*   **Check**: `Toast` component renders text safely via React.
*   **Check**: Pagination logic in `ProductService` does not expose arbitrary query execution to the client (fixed queries used).

## Recommendations
1.  **Schema Validation**: Implement Firestore rules to validate `products` data types.
2.  **Regular Updates**: Run `npm update` periodically to clear dev-dependency warnings.
