Seed the GoNow Firestore database with realistic demo data.

## Option A: In-app seeding (recommended)
1. Log in as Administrator
2. Navigate to **Settings → Maintenance → Seed Data**
3. Configure parameters:
   - **City**: Dubai, Amman, Doha, or Riyadh
   - **Industry**: General, Auto, Pharma, Construction, or Qameh
   - **Customers**: target customer count
   - **History window**: days of historical route data to generate
4. Click **Seed** — triggers the `reseed` Cloud Function

This wipes existing demo data (preserves `admin@thewarehouse.com`) and generates fresh data.

## Option B: Script (users only)
To seed only user accounts:
```bash
tsx scripts/seedUsers.ts
```

## Option C: Call the Cloud Function directly
```bash
# Requires firebase-admin and service-account.json
tsx scripts/seedUsers.ts
```

## What seeding generates
- **Users**: admin (preserved), manager, N employees with realistic names
- **Customers**: N customers with real coordinates for the selected city
- **Products**: industry-appropriate catalog
- **Routes**: historical routes across the configured date window
- **Maintenance records**: vehicle maintenance history

## Seeding rules
- `admin@thewarehouse.com` is NEVER deleted
- `manager@thewarehouse.com` is recreated each seed
- Employees are recreated: `employee1@thewarehouse.com` through `employeeN@...`
- ~75% of customers will have completed stops in history
- ~10% will have assigned but incomplete stops
- ~15% will have no route assignments

## After seeding
Verify in Firebase Console → Firestore:
- `users` collection has expected count
- `routes` collection has historical entries across date range
- `customers` collection has correct city coordinates
