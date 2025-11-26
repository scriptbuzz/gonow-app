import admin from 'firebase-admin';
import * as fs from 'fs';
import * as path from 'path';

const serviceAccountPath = path.resolve(process.cwd(), 'service-account.json');

if (!fs.existsSync(serviceAccountPath)) {
    console.error('Service account file not found at:', serviceAccountPath);
    process.exit(1);
}

const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));

admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
});

const usersToCreate = [
    {
        uid: 'user1',
        email: 'alice@example.com',
        password: 'password123',
        displayName: 'Alice Johnson'
    },
    {
        uid: 'user2',
        email: 'bob@example.com',
        password: 'password123',
        displayName: 'Bob Smith'
    },
    {
        uid: 'user3',
        email: 'charlie@example.com',
        password: 'password123',
        displayName: 'Charlie Brown'
    },
    {
        uid: 'user4',
        email: 'diana@example.com',
        password: 'password123',
        displayName: 'Diana Prince'
    }
];

async function createUsers() {
    for (const user of usersToCreate) {
        try {
            await admin.auth().createUser({
                uid: user.uid,
                email: user.email,
                emailVerified: true,
                password: user.password,
                displayName: user.displayName,
                disabled: false
            });
            console.log(`Successfully created new user: ${user.email}`);
        } catch (error: any) {
            if (error.code === 'auth/uid-already-exists' || error.code === 'auth/email-already-exists') {
                console.log(`User ${user.email} already exists. Updating...`);
                try {
                    await admin.auth().updateUser(user.uid, {
                        email: user.email,
                        password: user.password,
                        displayName: user.displayName
                    });
                    console.log(`Successfully updated user: ${user.email}`);
                } catch (updateError) {
                    console.error(`Error updating user ${user.email}:`, updateError);
                }
            } else {
                console.error(`Error creating user ${user.email}:`, error);
            }
        }
    }
    process.exit(0);
}

createUsers();
