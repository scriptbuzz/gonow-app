# Deployment Guide — GoNow Logistics Planner

Step-by-step guide to deploy GoNow to your own Firebase environment from scratch.

---

## Overview

GoNow runs entirely on Firebase. You will need:
- A Google account
- A Firebase project (free Spark plan works for evaluation; Blaze pay-as-you-go required for Cloud Functions)
- Node.js v22

The deployment covers:
1. Firebase project setup
2. Enabling required services
3. Local environment configuration
4. Deploying security rules
5. Deploying Cloud Functions
6. Deploying the frontend
7. Creating the first admin user
8. (Optional) Google Maps API

---

## Step 1 — Create a Firebase Project

1. Go to [console.firebase.google.com](https://console.firebase.google.com)
2. Click **Add project**
3. Enter a project name (e.g., `my-gonow`)
4. Disable Google Analytics if not needed → **Create project**
5. Note your **Project ID** (shown under the project name) — you'll need it throughout

> **Blaze plan required**: Cloud Functions (used for data seeding and storage stats) require the Blaze (pay-as-you-go) plan. Upgrade via **Spark → Upgrade** in the Firebase Console. Firebase's free tier is generous — a typical small deployment will stay within free limits.

---

## Step 2 — Enable Firebase Services

### Authentication
1. Firebase Console → **Authentication** → **Get started**
2. Under **Sign-in method**, enable **Email/Password**
3. Optionally enable **Phone** for phone auth

### Firestore
1. Firebase Console → **Firestore Database** → **Create database**
2. Choose **Start in production mode** (rules will be deployed from this repo)
3. Select a region close to your users → **Enable**

### Storage
1. Firebase Console → **Storage** → **Get started**
2. Choose **Start in production mode**
3. Select the same region as Firestore → **Done**

### Cloud Functions
No manual setup needed — Functions are deployed via CLI in a later step.

---

## Step 3 — Get Firebase Web App Credentials

1. Firebase Console → **Project Settings** (gear icon) → **General**
2. Scroll to **Your apps** → Click **Add app** → Select **Web** (`</>`)
3. Enter an app nickname → **Register app**
4. Copy the `firebaseConfig` object — you'll need these values:
   ```
   apiKey
   authDomain
   projectId
   storageBucket
   messagingSenderId
   appId
   ```

---

## Step 4 — Get a Service Account Key

Required for Cloud Functions and admin scripts (seeding, user management).

1. Firebase Console → **Project Settings** → **Service accounts**
2. Click **Generate new private key** → **Generate key**
3. Save the downloaded JSON file as `service-account.json` in the project root
4. **Never commit this file** — it is gitignored

---

## Step 5 — Configure Local Environment

Clone the repo and install dependencies:

```bash
git clone https://github.com/scriptbuzz/gonow-app.git
cd gonow-app
npm install
```

Create your environment file:

```bash
cp .env.example .env
```

Open `.env` and fill in your values:

```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project_id.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
VITE_GOOGLE_MAPS_API_KEY=          # optional — see Step 9
SEED_USER_PASSWORD=choose_a_strong_password
TEST_USER_PASSWORD=choose_a_strong_password
```

Create the Cloud Functions environment file:

```bash
cp functions/.env.example functions/.env
```

Open `functions/.env` and fill in:

```env
SEED_USER_PASSWORD=same_password_as_above
FIREBASE_STORAGE_BUCKET=your_project_id.firebasestorage.app
```

---

## Step 6 — Configure Firebase CLI

Install Firebase CLI if not already installed:

```bash
npm install -g firebase-tools
```

Log in and select your project:

```bash
firebase login
firebase use your_project_id
```

Verify:

```bash
firebase projects:list
```

---

## Step 7 — Update Firebase Project References

Update `.firebaserc` to point to your project:

```json
{
  "projects": {
    "default": "your_project_id"
  }
}
```

---

## Step 8 — Deploy

Run the full deployment:

```bash
npm run deploy
```

This will:
1. Bump the version in `package.json`
2. Compile Cloud Functions
3. Build the frontend (Vite)
4. Deploy Firestore security rules
5. Deploy Storage security rules
6. Deploy Cloud Functions
7. Deploy the frontend to Firebase Hosting

On success, the CLI will print your hosting URL:
```
✔ Deploy complete!
Hosting URL: https://your_project_id.web.app
```

### Deploy individual targets

```bash
npx firebase deploy --only hosting          # Frontend only
npx firebase deploy --only functions        # Cloud Functions only
npx firebase deploy --only firestore:rules  # Firestore rules only
npx firebase deploy --only storage          # Storage rules only
```

---

## Step 9 — Create the First Admin User

The app has no registration flow — users are created by an Administrator. Bootstrap the first admin account via script:

```bash
tsx scripts/setAdminRole.ts
```

Or manually:

1. Go to Firebase Console → **Authentication** → **Users** → **Add user**
2. Enter an email and password
3. Copy the **User UID**
4. Go to **Firestore** → create a document in the `users` collection with the UID as the document ID:
   ```json
   {
     "id": "paste_uid_here",
     "name": "Admin Name",
     "email": "admin@yourdomain.com",
     "role": "ADMINISTRATOR",
     "searchKey": "admin name"
   }
   ```
5. Log in to the app at your hosting URL with those credentials

---

## Step 10 — Seed Demo Data (Optional)

To populate the app with realistic demo data for testing:

1. Log in as Administrator
2. Navigate to **Settings → Maintenance → Seed Data**
3. Select a city, industry, and scale
4. Click **Seed**

This triggers the `reseed` Cloud Function and generates users, customers, products, and routes.

Default seeded accounts (password is your `SEED_USER_PASSWORD`):
- `admin@thewarehouse.com` — Administrator (never deleted by reseed)
- `manager@thewarehouse.com` — Manager
- `employee1@thewarehouse.com` through `employeeN@...` — Employees

---

## Step 11 — Google Maps API (Optional)

Without a Maps API key the app falls back to a local route optimisation algorithm. To enable Google Maps-powered route optimisation:

1. Go to [console.cloud.google.com](https://console.cloud.google.com)
2. Select your project → **APIs & Services** → **Enable APIs**
3. Enable:
   - **Maps JavaScript API**
   - **Directions API**
4. Go to **Credentials** → **Create credentials** → **API key**
5. **Restrict the key**:
   - Application restrictions: **HTTP referrers**
   - Add your hosting domain: `https://your_project_id.web.app/*`
6. Add the key to your `.env`:
   ```env
   VITE_GOOGLE_MAPS_API_KEY=your_maps_key
   ```
7. Redeploy: `npm run deploy`

---

## Firestore Indexes

Composite indexes are defined in `firestore.indexes.json` and deployed automatically with `npm run deploy`. If you deploy rules only and see index errors in the console, deploy indexes manually:

```bash
npx firebase deploy --only firestore:indexes
```

---

## Custom Domain (Optional)

1. Firebase Console → **Hosting** → **Add custom domain**
2. Follow the DNS verification steps for your domain registrar
3. Firebase provisions an SSL certificate automatically

---

## Troubleshooting

**Functions fail to deploy**
- Ensure you are on the Blaze plan
- Check Node version: `node --version` must be v22
- Run `npm --prefix functions run build` and check for TypeScript errors

**Blank screen after deploy**
- Check browser console for CSP errors
- Verify all `VITE_FIREBASE_*` variables are set correctly in `.env`
- Confirm the Vite build completed without errors

**Authentication not working**
- Confirm Email/Password is enabled in Firebase Console → Authentication → Sign-in method
- Check `VITE_FIREBASE_AUTH_DOMAIN` matches your project exactly

**Firestore permission denied**
- Ensure rules were deployed: `npx firebase deploy --only firestore:rules`
- Check the user document exists in the `users` collection with the correct `role` field

**Cloud Functions not found**
- Run `npx firebase deploy --only functions` and check for errors
- Confirm `service-account.json` is in the project root
