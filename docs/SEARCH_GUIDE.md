# Search Implementation Guide

## Overview
GoNow uses a standardized search experience across all management pages (`UserManagement`, `CustomerManagement`, `FleetManagement`, `ProductManagement`). This consistency is achieved through a reusable `SearchInput` component and a unified backend strategy for case-insensitive searching.

## Frontend Component: `SearchInput`
The `SearchInput` component (`components/SearchInput.tsx`) should be used for all list filtering interfaces.

### Usage
```tsx
import { SearchInput } from './SearchInput';

// ... inside component
<SearchInput
    value={searchTerm}
    onChange={setSearchTerm}
    placeholder={t('module.searchPlaceholder')}
    className="flex-1 min-w-[200px]"
/>
```

### Features
- **Standard Styling**: Consistent border, padding, and focus ring (indigo-500).
- **Icons**: Standard `Search` icon (left) and `X` clear button (right).
- **Behavior**: Auto-focus support and clear-on-click functionality.

## Backend: Case-Insensitive Search
To support scalable, case-insensitive searching in Firestore (which does not natively support lower-case queries efficiently without third-party tools), we use a `searchKey` pattern.

### The `searchKey` Field
- **Definition**: A lowercase version of the primary display name (e.g., `userName`, `customerName`).
- **Storage**: Stored as a persisted field in the Firestore document.
- **Maintenance**:
    - **Creation**: Generated when a new document is created.
    - **Updates**: Updated via client-side logic (`App.tsx` or service calls) whenever the name changes.
    - **Migration**: A Cloud Function `migrateSearchKeys` is available to backfill existing data.

### Query Pattern
When searching, always convert the user input to lowercase before querying:

```typescript
// Service Layer Example
async searchUsers(term: string): Promise<User[]> {
    const searchKey = term.toLowerCase().trim();
    // Use proper start/end semantics for prefix search
    const q = query(
        collection(db, 'users'), 
        where('searchKey', '>=', searchKey), 
        where('searchKey', '<=', searchKey + '\uf8ff')
    );
    // ...
}
```

## Best Practices
1. **Debouncing**: Always debounce search inputs (standard: 500ms) to prevent excessive read operations.
2. **Trimming**: Always `.trim()` inputs to avoid issues with copy-pasted whitespace.
3. **Empty State**: If the search term is empty, revert to the default paginated view or full list.
