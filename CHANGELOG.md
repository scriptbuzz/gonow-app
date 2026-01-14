# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]
## [0.1.806] - 2026-01-14
### Changed
- Automated deployment

## [0.1.805] - 2026-01-14
### Changed
- Automated deployment

## [0.1.804] - 2026-01-14
### Changed
- Automated deployment

## [0.1.803] - 2026-01-14
### Changed
- Automated deployment

## [0.1.802] - 2026-01-14
### Changed
- Automated deployment

## [0.1.801] - 2026-01-14
### Changed
- Automated deployment

## [0.1.800] - 2026-01-14
### Changed
- Automated deployment

## [0.1.799] - 2026-01-14
### Changed
- Automated deployment

## [0.1.798] - 2026-01-14
### Changed
- Automated deployment

## [0.1.797] - 2026-01-14
### Changed
- Automated deployment

## [0.1.796] - 2026-01-14
### Changed
- Automated deployment

## [0.1.795] - 2026-01-14
### Changed
- Automated deployment

## [0.1.794] - 2026-01-14
### Changed
- Automated deployment

## [0.1.793] - 2026-01-10
### Changed
- Automated deployment

## [0.1.792] - 2026-01-10
### Changed
- Automated deployment

## [0.1.791] - 2026-01-10
### Changed
- Automated deployment

## [0.1.790] - 2026-01-10
### Changed
- Automated deployment

## [0.1.789] - 2026-01-10
### Changed
- Automated deployment

## [0.1.788] - 2026-01-10
### Changed
- Automated deployment

### Security
- **Cloud Functions**: Enforced role-based authorization for `reseedData` (Administrator) and `getStorageStats` (Manager/Admin).
- **Firestore Rules**: Hardened rules for `routes`, `config/counters`, and `app_status` to prevent unauthorized access and spam.
- **Dependencies**: Upgraded `jsPDF` to `v4.0.0` to resolve a critical path-traversal vulnerability (GHSA-f8cm-6447-x5h2).
- **Environment**: Optimized `package.json` testing scripts for Windows PowerShell compatibility.

### Fixed
## [0.1.787] - 2026-01-10
### Changed
- Automated deployment
- Initial migration to CHANGELOG.md from PROJECT_STATUS.md
