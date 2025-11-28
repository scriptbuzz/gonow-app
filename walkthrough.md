# Walkthrough - Customer Visit History Report

The following changes have been made to implement the Customer Visit History report:

## 1. `components/Reporting.tsx`
- Added logic to calculate the last visit date for each customer based on completed task destinations.
- Implemented state for sorting (`sortBy`, `sortOrder`) and grouping (`groupBy`).
- Added a new UI section "Customer Visit History" below the existing reports.
- The new section allows users to:
    - Sort customers by Name or Last Visit Date.
    - Toggle sort order (Ascending/Descending).
    - Group customers by Region, City, or None.
- Displayed customer cards with:
    - Customer Name
    - Last Visit Date (colored green if visited, gray if never visited)
    - City and Region
    - Time of last visit (if applicable)

## 2. `locales/en.json` & `locales/ar.json`
- Added translation keys for the new report section:
    - `visitHistoryTitle`
    - `lastVisit`
    - `neverVisited`
    - `sortBy`
    - `groupBy`
    - `name`
    - `date`
    - `region`
    - `city`
    - `none`
    - `ascending`
    - `descending`

## Verification
- The build passed successfully.
- The new report should be visible in the "Reports" tab.
