# Testing Guide for GoNow

This document provides a comprehensive guide to the testing strategies and commands used in the GoNow application.

## Overview
- **Unit & Integration Testing**: [Vitest](https://vitest.dev/) (Fast, compatible with Vite)
- **End-to-End (E2E) Testing**: [Playwright](https://playwright.dev/) (Reliable, browser automation)

---

## 1. Unit & Integration Tests (Vitest)
Located in the `tests/` directory. These tests cover individual components, services, and utility functions.

### Commands
| Command | Description |
| :--- | :--- |
| `npm test` | Run all unit tests once. |
| `npm test -- --watch` | Run tests in watch mode (re-runs on save). |
| `npx vitest run --coverage` | Generate a test coverage report. |

### Key Test Suites
| File | Focus Area |
| :--- | :--- |
| `Auth.test.tsx` | Authentication flows (Email Login, Phone Auth, Sign Up), Profile completion, About Modal. |
| `RouteService.test.ts` | Backend service logic for Route ID generation and daily counters. |
| `RouteModal.test.tsx` | UI logic for creating new delivery routes. |
| `CameraCapture.test.tsx` | Camera permissions, image capture, and file conversion. |
| `imageUtils.test.ts` | Image compression and Base64 conversion helpers. |
| `CustomerManagement.test.tsx` | Adding and editing customers. |
| `EmployeePerformanceReport.test.tsx` | Reporting charts and data calculation. |
| `AppIntegration.test.tsx` | High-level app rendering. |

---

## 2. End-to-End (E2E) Tests (Playwright)
Located in the `tests/e2e/` directory. These tests simulate a "Robot User" interacting with the running application.

### Configuration
- **Config File**: `playwright.config.ts`
- **Base URL**: `http://localhost:3000` (The test runner starts the dev server automatically).
- **Mode**: **Headed** (Browser window is visible) by default. Change `headless: true` in config to run silently.

### Commands
| Command | Description |
| :--- | :--- |
| `npx playwright test` | Run all E2E tests. |
| `npx playwright test --ui` | Open the interactive Playwright UI runner (Best for debugging). |
| `npx playwright test --debug` | Run tests step-by-step. |

### Test Scenarios
| Spec File | Scenario Description |
| :--- | :--- |
| **`auth-flow.spec.ts`** | Verifies User Login and Logout functionality. |
| **`manager-role.spec.ts`** | Verifies a Manager can access protected areas (Team, Route Management, Reports, App Status). |
| **`route-flow.spec.ts`** | **Critical Path**: Creates a Route -> Marks a stop as Complete -> Deletes the Route. |

### Test Credentials
These credentials are safe to use in development/test environments.
- **User**: Manager
- **Email**: `manager@thewarehouse.com`
- **Password**: (Defined in `TEST_USER_PASSWORD` env variable)

---

## 3. Helper Scripts
Scripts used to prepare the environment for testing.

- **`scripts/ensure-test-user.ts`**
    - **Usage**: `tsx scripts/ensure-test-user.ts`
    - **Purpose**: Quickly ensures the test user (`manager@thewarehouse.com`) exists in Firebase Auth with the correct password and 'MANAGER' role. Useful if credentials get out of sync.

- **`scripts/seedFirestore.ts`**
    - **Usage**: `tsx scripts/seedFirestore.ts`
    - **Purpose**: Wipes and re-populates the entire Firestore database with consistent mock data (Users, Routes, Customers).
