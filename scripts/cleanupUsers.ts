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

async function cleanupOrphanedUsers() {
    console.log('Checking for orphaned users in Firestore...');

    const usersSnapshot = await db.collection('users').get();
    let deletedCount = 0;

    for (const doc of usersSnapshot.docs) {
        const userData = doc.data();
        const uid = doc.id;
        const email = userData.email;

        try {
            // Check if user exists in Auth
            await auth.getUser(uid);
            // If no error, user exists.
        } catch (error: any) {
            if (error.code === 'auth/user-not-found') {
                console.log(`User ${email} (UID: ${uid}) not found in Auth. Deleting from Firestore...`);
                await db.collection('users').doc(uid).delete();
                deletedCount++;
            } else {
                console.error(`Error checking user ${email} (UID: ${uid}):`, error.message);
            }
        }
    }

    console.log(`Cleanup complete. Deleted ${deletedCount} orphaned user documents.`);
    process.exit(0);
}

cleanupOrphanedUsers();
