import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import * as fs from 'fs';
import * as path from 'path';

const serviceAccountPath = path.resolve(process.cwd(), 'service-account.json');
const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));

if (!getApps().length) {
    initializeApp({
        credential: cert(serviceAccount)
    });
}

const db = getFirestore();

async function verify() {
    try {
        console.log('Attempting to read from Firestore with new key...');
        const snapshot = await db.collection('tenants').limit(1).get();
        console.log(`✅ Success! Read ${snapshot.size} documents.`);
        process.exit(0);
    } catch (error) {
        console.error('❌ Authentication failed:', error);
        process.exit(1);
    }
}

verify();
