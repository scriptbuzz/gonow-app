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

    // Fetch user profile from Firestore
    const userDoc = await db.collection('users').doc(request.auth.uid).get();
    const userData = userDoc.data();
    const role = userData?.role;
    const tenantId = userData?.tenantId;

    if (!tenantId || (role !== 'MANAGER' && role !== 'ADMINISTRATOR')) {
        throw new HttpsError('permission-denied', 'Unauthorized access to system stats or missing Tenant ID.');
    }

    try {
        // 1. Calculate Storage Stats (Tenant-specific prefix)
        const bucket = storage.bucket();
        const tenantPrefix = `tenants/${tenantId}/`;

        const [files] = await bucket.getFiles({ prefix: tenantPrefix });

        const storageStats: StorageStats = {
            totalBytes: 0,
            totalFiles: 0,
            folders: {}
        };

        for (const file of files) {
            const size = parseInt(String(file.metadata.size || '0'));
            storageStats.totalBytes += size;
            storageStats.totalFiles += 1;

            // Extract relative folder name after tenant prefix
            // Path: "tenants/T123/proofs/2023/10/img.jpg" -> "proofs"
            const relativePath = file.name.substring(tenantPrefix.length);
            const parts = relativePath.split('/');
            const topLevel = parts.length > 1 ? parts[0] : 'root';

            if (!storageStats.folders[topLevel]) {
                storageStats.folders[topLevel] = { size: 0, count: 0 };
            }
            storageStats.folders[topLevel].size += size;
            storageStats.folders[topLevel].count += 1;
        }

        // 2. Calculate Firestore Stats (Tenant-specific counts)
        const firestoreStats: FirestoreStats = {
            totalDocuments: 0,
            totalApproxBytes: 0,
            collections: {}
        };

        // Tenant-aware collections to audit
        const tenantCollections = ['users', 'customers', 'products', 'routes', 'vehicles', 'app_issues'];

        for (const colId of tenantCollections) {
            const col = db.collection(colId);
            // Count documents filtered by tenantId
            const snapshot = await col.where('tenantId', '==', tenantId).count().get();
            const count = snapshot.data().count;

            // Sample 1 document to estimate size
            let avgDocSize = 0;
            if (count > 0) {
                const sampleSnap = await col.where('tenantId', '==', tenantId).limit(1).get();
                if (!sampleSnap.empty) {
                    const docData = sampleSnap.docs[0].data();
                    const docJson = JSON.stringify(docData);
                    avgDocSize = docJson.length + sampleSnap.docs[0].id.length;
                }
            }

            const approxSize = count * avgDocSize;

            firestoreStats.totalDocuments += count;
            firestoreStats.totalApproxBytes += approxSize;
            firestoreStats.collections[colId] = { count, approxSize };
        }

        // Special case: config/{tenantId}
        const configSnap = await db.collection('config').doc(tenantId).get();
        if (configSnap.exists) {
            const configData = configSnap.data();
            const configSize = JSON.stringify(configData).length + configSnap.id.length;
            firestoreStats.totalDocuments += 1;
            firestoreStats.totalApproxBytes += configSize;
            firestoreStats.collections['config'] = { count: 1, approxSize: configSize };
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
