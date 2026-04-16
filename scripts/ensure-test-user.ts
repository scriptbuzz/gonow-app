import admin from 'firebase-admin';
import serviceAccount from '../service-account.json' assert { type: "json" };
// Or just rely on standard json import if supported by tsx/node version, but tsx usually handles it.
// The previous error was accessing admin.apps.length on undefined admin.

// Re-importing serviceAccount as previous might have issues if not asserted or configured.
// But let's stick to the import fix first.

import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const serviceAccountData = require('../service-account.json');


admin.initializeApp({
    credential: admin.credential.cert(serviceAccountData)
});

const db = admin.firestore();
const auth = admin.auth();

const email = 'manager@thewarehouse.com';
const password = process.env.SEED_USER_PASSWORD;

if (!password) {
    console.error('❌ SEED_USER_PASSWORD environment variable is not set.');
    process.exit(1);
}
const name = 'Manager';

async function ensureUser() {
    try {
        console.log(`Checking user ${email}...`);
        let userRecord;
        try {
            userRecord = await auth.getUserByEmail(email);
            console.log('User exists:', userRecord.uid);

            // Update password to ensure it matches
            await auth.updateUser(userRecord.uid, {
                password: password,
                displayName: name // Update display name too
            });
            console.log('Password and Display Name updated.');

        } catch (e: any) {
            if (e.code === 'auth/user-not-found') {
                console.log('Creating user...');
                userRecord = await auth.createUser({
                    email,
                    password,
                    displayName: name,
                    emailVerified: true
                });
                console.log('User created:', userRecord.uid);
            } else {
                throw e;
            }
        }

        // Ensure Firestore document exists and has correct role
        const userRef = db.collection('users').doc(userRecord.uid);
        await userRef.set({
            id: userRecord.uid,
            email,
            name,
            role: 'MANAGER',
            phoneNumber: ''
        }, { merge: true });

        console.log('User role successfully set to MANAGER in Firestore.');
        process.exit(0);
    } catch (error) {
        console.error('Error ensuring user:', error);
        process.exit(1);
    }
}

ensureUser();
