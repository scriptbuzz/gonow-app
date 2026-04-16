import * as admin from 'firebase-admin';
import * as path from 'path';

// Set default password for seeding if not present
if (!process.env.SEED_USER_PASSWORD) {
    console.warn("CLI: SEED_USER_PASSWORD not set. Using default 'password123' for existing users check.");
    process.env.SEED_USER_PASSWORD = 'password123';
}

// Initialize Admin SDK BEFORE importing reseed.ts
if (admin.apps.length === 0) {
    try {
        // Resolve path relative to THIS file (lib/scripts/run_reseed.js)
        // ../../../service-account.json -> root/service-account.json
        const serviceAccountPath = path.resolve(__dirname, '../../../service-account.json');
        console.log(`CLI: Loading service account from: ${serviceAccountPath}`);

        const serviceAccount = require(serviceAccountPath);

        admin.initializeApp({
            credential: admin.credential.cert(serviceAccount),
            storageBucket: process.env.FIREBASE_STORAGE_BUCKET
        });
        console.log("CLI: Firebase Admin initialized with Service Account.");
    } catch (e: any) {
        console.error("CLI: Failed to load service account or initialize admin.", e.message);
        process.exit(1);
    }
}

async function run() {
    console.log("CLI: Starting Database Reseed...");
    try {
        // Dynamic import to ensure admin is initialized first
        const { reseedDatabase } = await import('../reseed');

        const result = await reseedDatabase({
            // Override options if needed for CLI run
            city: 'Amman, Jordan',
            numCustomers: 15,
            daysBack: 7
        });
        console.log("CLI: Success!", result);
        process.exit(0);
    } catch (error) {
        console.error("CLI: Failed.", error);
        process.exit(1);
    }
}

run();
