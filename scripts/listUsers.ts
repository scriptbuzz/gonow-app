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

const auth = admin.auth();

async function listUsers() {
    console.log('Listing current users and UIDs:');
    const listUsersResult = await auth.listUsers(1000);
    listUsersResult.users.forEach((userRecord) => {
        console.log(`- ${userRecord.email}: ${userRecord.uid}`);
    });
    process.exit(0);
}

listUsers();
