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

const usersToSeed = [
    {
        uid: 'user1',
        email: 'alice@example.com',
        name: 'Alice Johnson',
        phoneNumber: '',
        role: 'MANAGER'
    },
    {
        uid: 'user2',
        email: 'bob@example.com',
        name: 'Bob Smith',
        phoneNumber: '',
        role: 'EMPLOYEE'
    },
    {
        uid: 'user3',
        email: 'charlie@example.com',
        name: 'Charlie Brown',
        phoneNumber: '',
        role: 'EMPLOYEE'
    },
    {
        uid: 'user4',
        email: 'diana@example.com',
        name: 'Diana Prince',
        phoneNumber: '',
        role: 'VIEWER'
    }
];

async function seedUsers() {
    console.log('Seeding users to Firestore...');
    for (const user of usersToSeed) {
        try {
            await db.collection('users').doc(user.uid).set({
                id: user.uid,
                name: user.name,
                email: user.email,
                phoneNumber: user.phoneNumber,
                role: user.role,
                createdAt: admin.firestore.FieldValue.serverTimestamp()
            }, { merge: true });
            console.log(`Synced user: ${user.email}`);
        } catch (error) {
            console.error(`Error syncing user ${user.email}:`, error);
        }
    }
    console.log('Done.');
    process.exit(0);
}

seedUsers();
