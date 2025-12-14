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

async function setAdminRole(email: string) {
    console.log(`Searching for user with email: ${email}...`);

    try {
        const usersRef = db.collection('users');
        const snapshot = await usersRef.where('email', '==', email).get();

        if (snapshot.empty) {
            console.log('❌ No user found with that email.');
            return;
        }

        const userDoc = snapshot.docs[0];
        await userDoc.ref.update({ role: 'ADMINISTRATOR' });
        console.log(`✅ Successfully updated role to ADMINISTRATOR for user: ${email} (${userDoc.id})`);

    } catch (error) {
        console.error('Error updating user:', error);
    }
}

// Get email from command line arg
const email = process.argv[2];
if (!email) {
    console.error('Please provide an email address. Usage: tsx scripts/setAdminRole.ts <email>');
    process.exit(1);
}

setAdminRole(email);
