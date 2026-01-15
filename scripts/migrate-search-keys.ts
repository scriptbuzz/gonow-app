import admin from 'firebase-admin';
import * as fs from 'fs';
import * as path from 'path';

// 1. Initialize Firebase Admin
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

async function migrateSearchKeys() {
    console.log('\n=============================================');
    console.log('🔍  STARTING SEARCH KEY MIGRATION');
    console.log('=============================================\n');

    const collections = ['users', 'customers', 'products'];

    for (const collName of collections) {
        console.log(`Processing collection: ${collName}...`);
        const snapshot = await db.collection(collName).get();

        let batch = db.batch();
        let count = 0;
        let totalProcessed = 0;

        for (const doc of snapshot.docs) {
            const data = doc.data();
            if (data.name && !data.searchKey) {
                batch.update(doc.ref, {
                    searchKey: data.name.toLowerCase()
                });
                count++;
                totalProcessed++;
            }

            // Commit batch every 400 docs
            if (count >= 400) {
                await batch.commit();
                console.log(`   - Committed batch of 400 for ${collName}`);
                batch = db.batch();
                count = 0;
            }
        }

        if (count > 0) {
            await batch.commit();
        }

        console.log(`✅ Finished ${collName}. Migrated ${totalProcessed} records.\n`);
    }

    console.log('=============================================');
    console.log('🎉  MIGRATION COMPLETE');
    console.log('=============================================\n');
    process.exit(0);
}

migrateSearchKeys().catch(err => {
    console.error('Migration failed:', err);
    process.exit(1);
});
