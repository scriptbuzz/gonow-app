
import * as functions from 'firebase-functions/v1';
import { db } from './init';

export const migrateSearchKeys = functions.https.onCall(async (data: any, context: functions.https.CallableContext) => {
    // Basic authorization check
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'The function must be called while authenticated.');
    }

    const collections = ['users', 'customers', 'products'];
    const results: Record<string, number> = {};

    for (const collName of collections) {
        const snapshot = await db.collection(collName).get();
        const batch = db.batch();
        let count = 0;

        snapshot.docs.forEach(snapshotDoc => {
            const docData = snapshotDoc.data();
            if (docData.name && !docData.searchKey) {
                batch.update(snapshotDoc.ref, {
                    searchKey: docData.name.toLowerCase()
                });
                count++;
            }
        });

        if (count > 0) {
            await batch.commit();
        }
        results[collName] = count;
    }

    return { success: true, migrated: results };
});
