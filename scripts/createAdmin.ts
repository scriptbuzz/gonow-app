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

const adminUser = {
    email: 'admin@qmehalbarakeh.com',
    password: 'Antigravity=6',
    displayName: 'System Administrator',
    role: 'ADMINISTRATOR'
};

async function createAdmin() {
    console.log('\n=============================================');
    console.log('🚀  CREATING ADMINISTRATOR USER');
    console.log('=============================================\n');

    let uid = '';

    // 1. Create or Update Auth User
    try {
        const userRecord = await admin.auth().createUser({
            email: adminUser.email,
            emailVerified: true,
            password: adminUser.password,
            displayName: adminUser.displayName,
            disabled: false
        });
        uid = userRecord.uid;
        console.log(`   ✅ Created Auth user: ${adminUser.email} (UID: ${uid})`);
    } catch (error: any) {
        if (error.code === 'auth/email-already-exists') {
            try {
                const userRecord = await admin.auth().getUserByEmail(adminUser.email);
                uid = userRecord.uid;
                await admin.auth().updateUser(uid, {
                    password: adminUser.password,
                    displayName: adminUser.displayName
                });
                console.log(`   ✅ Updated Auth user: ${adminUser.email} (UID: ${uid})`);
            } catch (updateError) {
                console.error(`   ❌ Error updating Auth user ${adminUser.email}:`, updateError);
                process.exit(1);
            }
        } else {
            console.error(`   ❌ Error creating Auth user ${adminUser.email}:`, error);
            process.exit(1);
        }
    }

    // 2. Sync to Firestore
    try {
        await db.collection('users').doc(uid).set({
            id: uid,
            name: adminUser.displayName,
            email: adminUser.email,
            role: adminUser.role,
            createdAt: admin.firestore.FieldValue.serverTimestamp()
        }, { merge: true });
        console.log(`   ✅ Synced Firestore profile: ${adminUser.email} (${adminUser.role})`);
    } catch (error) {
        console.error(`   ❌ Error syncing Firestore profile ${adminUser.email}:`, error);
        process.exit(1);
    }

    console.log('\n=============================================');
    console.log('🎉  ADMIN CREATION COMPLETE');
    console.log('=============================================\n');
    process.exit(0);
}

createAdmin();
