import { onCall, HttpsError } from "firebase-functions/v2/https";
import * as admin from "firebase-admin";

// Ensure admin is initialized (shared with reseed.ts usually, but safe to check)
if (admin.apps.length === 0) {
    admin.initializeApp();
}

const db = admin.firestore();
const storage = admin.storage();

interface FolderStats {
    size: number;
    count: number;
}

interface StorageStats {
    totalBytes: number;
    totalFiles: number;
    folders: Record<string, FolderStats>;
}

interface CollectionStats {
    count: number;
    approxSize: number;
}

interface FirestoreStats {
    totalDocuments: number;
    totalApproxBytes: number;
    collections: Record<string, CollectionStats>;
}

interface StatsResponse {
    storage: StorageStats;
    firestore: FirestoreStats;
}

export const getStorageStats = onCall({
    timeoutSeconds: 540,
    memory: "512MiB", // specific memory requirement if needed
    cors: true,
    region: "us-central1"
}, async (request) => {

    // Security: Only allow authenticated users with appropriate roles (Manager/Admin)
    if (!request.auth) {
        throw new HttpsError('unauthenticated', 'User must be authenticated.');
    }

    // Fetch user role from Firestore
    const userDoc = await db.collection('users').doc(request.auth.uid).get();
    const userData = userDoc.data();
    const role = userData?.role;

    if (role !== 'MANAGER' && role !== 'ADMINISTRATOR') {
        throw new HttpsError('permission-denied', 'Unauthorized access to system stats.');
    }

    try {
        // 1. Calculate Storage Stats (Buckets)
        const bucket = storage.bucket();
        // Note: bucket() gets the default bucket. If multiple, name must be specified.

        const [files] = await bucket.getFiles();

        const storageStats: StorageStats = {
            totalBytes: 0,
            totalFiles: 0,
            folders: {}
        };

        for (const file of files) {
            const size = parseInt(String(file.metadata.size || '0'));
            storageStats.totalBytes += size;
            storageStats.totalFiles += 1;

            // Extract top-level folder name
            // Path example: "proofs/2023/10/img.jpg" -> "proofs"
            const parts = file.name.split('/');
            const topLevel = parts.length > 1 ? parts[0] : 'root';

            if (!storageStats.folders[topLevel]) {
                storageStats.folders[topLevel] = { size: 0, count: 0 };
            }
            storageStats.folders[topLevel].size += size;
            storageStats.folders[topLevel].count += 1;
        }

        // 2. Calculate Firestore Stats (Documents)
        const firestoreStats: FirestoreStats = {
            totalDocuments: 0,
            totalApproxBytes: 0,
            collections: {}
        };

        const collections = await db.listCollections();

        for (const col of collections) {
            // Use count() aggregation for fast/cheap counting
            const snapshot = await col.count().get();
            const count = snapshot.data().count;

            // Sample 1 document to estimate size
            let avgDocSize = 0;
            if (count > 0) {
                const sampleSnap = await col.limit(1).get();
                if (!sampleSnap.empty) {
                    // Rough estimate: JSON stringify of data + id length
                    const docData = sampleSnap.docs[0].data();
                    const docJson = JSON.stringify(docData);
                    avgDocSize = docJson.length + sampleSnap.docs[0].id.length;
                }
            }

            const approxSize = count * avgDocSize;

            firestoreStats.totalDocuments += count;
            firestoreStats.totalApproxBytes += approxSize;
            firestoreStats.collections[col.id] = { count, approxSize };
        }

        const response: StatsResponse = {
            storage: storageStats,
            firestore: firestoreStats
        };

        return response;

    } catch (error: any) {
        console.error("Error calculating storage stats:", error);
        throw new HttpsError('internal', `Failed to calculate stats: ${error.message}`);
    }
});
