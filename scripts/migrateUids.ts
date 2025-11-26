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

const BAD_UIDS = ['user1', 'user2', 'user3', 'user4'];
const DEFAULT_PASSWORD = 'password123';

async function migrateUser(oldUid: string) {
    console.log(`\nMigrating user with old UID: ${oldUid}...`);

    // 1. Get current data
    let userAuth;
    try {
        userAuth = await auth.getUser(oldUid);
    } catch (e) {
        console.log(`User ${oldUid} not found in Auth. Skipping.`);
        return;
    }

    const userDocRef = db.collection('users').doc(oldUid);
    const userDocSnap = await userDocRef.get();
    const userData = userDocSnap.exists ? userDocSnap.data() : {};

    console.log(`Found user: ${userAuth.email} (${userData?.name || 'No Name'})`);

    // 2. Delete old user
    await auth.deleteUser(oldUid);
    if (userDocSnap.exists) {
        await userDocRef.delete();
    }
    console.log(`Deleted old user ${oldUid}`);

    // 3. Create new user with auto-generated UID
    const newUserAuth = await auth.createUser({
        email: userAuth.email,
        emailVerified: true,
        password: DEFAULT_PASSWORD,
        displayName: userAuth.displayName || userData?.name,
        phoneNumber: userAuth.phoneNumber,
        disabled: userAuth.disabled
    });

    const newUid = newUserAuth.uid;
    console.log(`Created new user with UID: ${newUid}`);

    // 4. Re-create Firestore doc
    if (userData) {
        const newUserData = {
            ...userData,
            id: newUid // Update ID field
        };
        await db.collection('users').doc(newUid).set(newUserData);
        console.log(`Created Firestore doc for ${newUid}`);
    }

    // 5. Update references in 'todos' (assigneeId)
    const todosSnapshot = await db.collection('todos').where('assigneeId', '==', oldUid).get();
    if (!todosSnapshot.empty) {
        console.log(`Updating ${todosSnapshot.size} tasks assigned to this user...`);
        const batch = db.batch();
        todosSnapshot.docs.forEach(doc => {
            batch.update(doc.ref, { assigneeId: newUid });
        });
        await batch.commit();
        console.log(`Tasks updated.`);
    } else {
        console.log(`No tasks found for this user.`);
    }
}

async function runMigration() {
    for (const uid of BAD_UIDS) {
        await migrateUser(uid);
    }
    console.log('\nMigration complete.');
    process.exit(0);
}

runMigration();
