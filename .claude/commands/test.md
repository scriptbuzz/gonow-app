Run tests for the GoNow app.

## Unit & component tests (Vitest)

```bash
npm test                          # Run all tests once
npm test -- --watch               # Watch mode (re-runs on save)
npx vitest run --coverage         # With coverage report
```

Tests are in `tests/`. Key suites:
- `Auth.test.tsx` — login flows, phone auth
- `RouteService.test.ts` — route ID generation, daily counters
- `CustomerManagement.test.tsx` — customer CRUD
- `CameraCapture.test.tsx` — camera permissions, image capture
- `AppIntegration.test.tsx` — top-level rendering

## E2E tests (Cypress)

Requires the dev server running on port 3000 and a test user in Firebase Auth.

```bash
# Ensure test user exists first:
tsx scripts/ensure-test-user.ts

# Run E2E tests:
npm run test:e2e          # Headless
npm run test:e2e:headed   # With browser (useful for debugging)
```

Cypress specs are in `cypress/e2e/`:
- `auth-flow.cy.ts` — login/logout
- `route-flow.cy.ts` — create, complete, delete a route
- `customer-flow.cy.ts` — customer CRUD
- `team-flow.cy.ts` — team member management

## Before submitting a PR
```bash
npm test                  # All unit tests pass
npm run build             # Production build succeeds (catches TypeScript errors)
```
