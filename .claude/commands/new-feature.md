Add a new feature or module to GoNow.

## Checklist

### 1. Define types
Add new interfaces and enums to `types.ts`. Use existing patterns — check how `Route`, `Customer`, `Vehicle` are defined.

### 2. Create the service
Add a new file in `services/myFeatureService.ts`.
- Follow cursor-based pagination pattern (see `customerService.ts`)
- Export plain functions or an object — no class instances unless secondary Firebase app is needed
- If search is needed, store a `searchKey = name.toLowerCase()` field and use the range query pattern

### 3. Build the component
Create `components/MyFeature.tsx`.
- Use Tailwind CSS utility classes
- All user-visible strings through `useTranslation()` — no hardcoded English
- Role-gate sensitive actions: check the user's role before rendering edit/delete buttons
- Emit data changes back to `App.tsx` via callback props or update `DataContext`

### 4. Wire up navigation
- Add tab entry in `components/App/Sidebar.tsx` with a role visibility check
- Add the tab case to `App.tsx` render switch

### 5. Update Firestore rules
Edit `firestore.rules` to add read/write rules for any new collection.
- Follow the existing helper function pattern (`isAuthenticated()`, `isManager()`)
- Always restrict writes to appropriate roles
- Test with the emulator before deploying

### 6. Add i18n strings
Add keys to both `locales/en.json` **and** `locales/ar.json` at the same time. Never leave one language missing keys.

### 7. Write tests
Create `tests/MyFeature.test.tsx`. Cover:
- Component renders without errors
- Role gates work (renders correctly for manager, restricted for viewer)
- Key interactions (create, edit, delete flows)

### 8. Deploy Firestore rules first
If new collection rules are needed, deploy rules before deploying the frontend:
```bash
npx firebase deploy --only firestore:rules
```
Then deploy everything:
```bash
npm run deploy
```

## Patterns to reuse

| Need | Where to look |
|---|---|
| Paginated list | `services/customerService.ts` + `components/CustomerManagement.tsx` |
| Search input | `components/SearchInput.tsx` |
| Confirm before delete | `components/ConfirmationModal.tsx` |
| Create/edit modal | `components/CustomerModal.tsx` or `components/UserModal.tsx` |
| Date range filter | `components/DateRangeFilter.tsx` |
| PDF export | `components/DownloadButton.tsx` |
| Print | `components/PrintButton.tsx` |
| Loading state | `components/UI/LoadingSpinner.tsx` |
| Toast notifications | `components/Toast.tsx` |
| Page header | `components/PageHeader.tsx` |
