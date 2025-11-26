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

const MANAGERS = [
    { name: 'Rabee Zureikat', email: 'rabee@company.com', password: 'password123' },
    { name: 'Lama Khatib', email: 'lama@company.com', password: 'password123' },
    { name: 'Test Manager', email: 'manager@test.com', password: 'password123' }
];

async function setupManagers() {
    console.log('Setting up Managers...');

    for (const m of MANAGERS) {
        let uid = '';
        try {
            const userRecord = await auth.getUserByEmail(m.email);
            uid = userRecord.uid;
            console.log(`User ${m.email} exists. Updating profile...`);
            await auth.updateUser(uid, { displayName: m.name });
        } catch (error: any) {
            if (error.code === 'auth/user-not-found') {
                console.log(`Creating user ${m.email}...`);
                const newUser = await auth.createUser({
                    email: m.email,
                    password: m.password,
                    displayName: m.name
                });
                uid = newUser.uid;
            } else {
                console.error('Error checking user:', error);
                continue;
            }
        }

        // Set/Update in Firestore as MANAGER
        await db.collection('users').doc(uid).set({
            id: uid,
            name: m.name,
            email: m.email,
            role: 'MANAGER',
            phoneNumber: '',
            createdAt: admin.firestore.FieldValue.serverTimestamp()
        }, { merge: true });
        console.log(`Set ${m.name} as MANAGER.`);
    }

    // Demote Alice if she exists and is a manager
    try {
        const alice = await auth.getUserByEmail('alice@example.com');
        await db.collection('users').doc(alice.uid).update({
            role: 'EMPLOYEE'
        });
        console.log('Demoted Alice to EMPLOYEE.');
    } catch (e) {
        // Alice might not exist or other error, ignore
    }

    console.log('Done.');
    process.exit(0);
}

setupManagers();
