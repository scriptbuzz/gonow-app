import admin from 'firebase-admin';
import * as fs from 'fs';
import * as path from 'path';

// 1. Initialize Firebase Admin
const serviceAccountPath = path.resolve(process.cwd(), 'service-account.json');

if (!fs.existsSync(serviceAccountPath)) {
    console.error('Service account file not found at:', serviceAccountPath);
    console.error('Please ensure you have a valid service-account.json in the root directory.');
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

async function cleanupAuthUsers() {
    console.log('\n=============================================');
    console.log('🧹  STARTING AUTH USER CLEANUP');
    console.log('=============================================\n');

    try {
        // 2. Fetch all Firestore Users (The Source of Truth)
        console.log('📥  Fetching valid users from Firestore...');
        const usersSnapshot = await db.collection('users').get();
        const validUserIds = new Set<string>();
        usersSnapshot.forEach(doc => validUserIds.add(doc.id));
        console.log(`   ✅ Found ${validUserIds.size} valid users in Firestore.`);

        // 3. Fetch all Auth Users
        console.log('📥  Fetching users from Firebase Authentication...');
        const listUsersResult = await auth.listUsers(1000); // Adjust batch size if needed
        const authUsers = listUsersResult.users;
        console.log(`   ✅ Found ${authUsers.length} users in Authentication.`);

        // 4. Identify Orphaned Auth Users
        const usersToDelete: string[] = [];
        authUsers.forEach(user => {
            if (!validUserIds.has(user.uid)) {
                usersToDelete.push(user.uid);
                console.log(`   ⚠️  Orphan found: ${user.email} (${user.uid}) - Will be deleted.`);
            }
        });

        if (usersToDelete.length === 0) {
            console.log('\n   ✨ No orphaned users found. Auth and Firestore are in sync.');
        } else {
            console.log(`\n   🗑️  Deleting ${usersToDelete.length} orphaned users...`);

            // 5. Delete Orphaned Users
            const deleteResult = await auth.deleteUsers(usersToDelete);

            console.log(`   ✅ Successfully deleted ${deleteResult.successCount} users.`);
            if (deleteResult.failureCount > 0) {
                console.error(`   ❌ Failed to delete ${deleteResult.failureCount} users.`);
                deleteResult.errors.forEach(err => {
                    console.error(`      - Error: ${err.error.toJSON()}`);
                });
            }
        }

    } catch (error) {
        console.error('❌  Error during cleanup:', error);
        process.exit(1);
    }

    console.log('\n=============================================');
    console.log('🎉  CLEANUP COMPLETE');
    console.log('=============================================\n');
    process.exit(0);
}

cleanupAuthUsers();
