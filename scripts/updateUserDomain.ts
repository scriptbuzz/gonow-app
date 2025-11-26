import admin from 'firebase-admin';
import * as fs from 'fs';
import * as path from 'path';

const serviceAccountPath = path.resolve(process.cwd(), 'service-account.json');

if (!fs.existsSync(serviceAccountPath)) {
    console.error('Service account file not found at:', serviceAccountPath);
    process.exit(1);
}

const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));

if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
    });
}

const db = admin.firestore();
const auth = admin.auth();

const USERS_TO_UPDATE = [
    { oldEmail: 'rabee@company.com', newEmail: 'rabee@qmehalbarakeh.com' },
    { oldEmail: 'lama@company.com', newEmail: 'lama@qmehalbarakeh.com' },
    { oldEmail: 'manager@test.com', newEmail: 'manager@qmehalbarakeh.com' },
    { oldEmail: 'alice@example.com', newEmail: 'alice@qmehalbarakeh.com' },
    { oldEmail: 'bob@example.com', newEmail: 'bob@qmehalbarakeh.com' },
    { oldEmail: 'charlie@example.com', newEmail: 'charlie@qmehalbarakeh.com' },
    { oldEmail: 'diana@example.com', newEmail: 'diana@qmehalbarakeh.com' },
    { oldEmail: 'user2@example.com', newEmail: 'user2@qmehalbarakeh.com' }, // Bob's ID might be user2 in some contexts
    { oldEmail: 'user3@example.com', newEmail: 'user3@qmehalbarakeh.com' }, // Charlie's ID might be user3
];

async function updateEmails() {
    console.log('Updating user emails to @qmehalbarakeh.com...');

    for (const u of USERS_TO_UPDATE) {
        try {
            // 1. Find user by OLD email
            let userRecord;
            try {
                userRecord = await auth.getUserByEmail(u.oldEmail);
            } catch (e: any) {
                if (e.code === 'auth/user-not-found') {
                    console.log(`User ${u.oldEmail} not found in Auth. Skipping.`);
                    continue;
                }
                throw e;
            }

            // 2. Update email in Firebase Auth
            await auth.updateUser(userRecord.uid, {
                email: u.newEmail,
                emailVerified: true // Auto-verify since we are admin
            });
            console.log(`Updated Auth email for ${u.oldEmail} -> ${u.newEmail}`);

            // 3. Update email in Firestore
            const userDocRef = db.collection('users').doc(userRecord.uid);
            const docSnap = await userDocRef.get();

            if (docSnap.exists) {
                await userDocRef.update({ email: u.newEmail });
                console.log(`Updated Firestore email for ${u.oldEmail} -> ${u.newEmail}`);
            } else {
                console.log(`Firestore doc for ${u.oldEmail} (uid: ${userRecord.uid}) not found.`);
            }

        } catch (error: any) {
            console.error(`Error updating ${u.oldEmail}:`, error.message);
        }
    }

    console.log('Done.');
    process.exit(0);
}

updateEmails();
