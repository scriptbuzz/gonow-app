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

const VALID_DOMAIN = '@qmehalbarakeh.com';

async function removeInvalidDomainUsers() {
    console.log(`Scanning for users without domain ${VALID_DOMAIN}...`);

    let nextPageToken;
    let deletedCount = 0;

    // 1. Scan Auth Users
    do {
        const listUsersResult = await auth.listUsers(1000, nextPageToken);

        for (const userRecord of listUsersResult.users) {
            if (userRecord.email && !userRecord.email.endsWith(VALID_DOMAIN)) {
                console.log(`Deleting invalid user: ${userRecord.email} (${userRecord.uid})`);

                try {
                    // Delete from Auth
                    await auth.deleteUser(userRecord.uid);

                    // Delete from Firestore
                    await db.collection('users').doc(userRecord.uid).delete();

                    deletedCount++;
                } catch (error: any) {
                    console.error(`Error deleting ${userRecord.email}:`, error.message);
                }
            }
        }

        nextPageToken = listUsersResult.pageToken;
    } while (nextPageToken);

    console.log('Auth scan complete.');

    // 2. Scan Firestore for any remaining documents with invalid emails
    // (In case there are users in Firestore that aren't in Auth, although we just cleaned them up)
    console.log('Scanning Firestore for any remaining invalid domain documents...');
    const usersSnapshot = await db.collection('users').get();

    for (const doc of usersSnapshot.docs) {
        const userData = doc.data();
        if (userData.email && !userData.email.endsWith(VALID_DOMAIN)) {
            console.log(`Deleting Firestore-only invalid user: ${userData.email} (${doc.id})`);
            await db.collection('users').doc(doc.id).delete();
            deletedCount++;
        }
    }

    console.log(`Cleanup complete. Removed ${deletedCount} users with invalid domains.`);
    process.exit(0);
}

removeInvalidDomainUsers();
