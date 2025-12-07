# Security Audit Findings

**Date**: 2025-12-07

## 1. Critical: Git-tracked Secrets
*   **Issue**: `service-account.json` was detected in the git index. This file contains administrative credentials.
*   **Action**: Executed `git rm --cached service-account.json` to remove it from git tracking while preserving the local file.
*   **Recommendation**: If this repository is shared or public, **IMMEDIATELY REVOKE** the key in the Firebase Console and generate a new one.

## 2. Missing Security Rules
*   **Issue**: No `firestore.rules` or `storage.rules` defined, defaulting to project-wide settings (often insecure).
*   **Action**: Created default rules requiring authentication (`if request.auth != null`) for all reads and writes.
*   **Recommendation**: Review and customize these rules to enforce data isolation (e.g., users can only read their own data).

## 3. Dependency Vulnerabilities
*   **Issue**: `npm audit` identified 1 high severity vulnerability in `jws`.
*   **Action**: Running `npm audit fix` to attempt resolution.

## 4. Environment Variables
*   **Status**: Passed. Frontend usage of `import.meta.env` follows best practices.
