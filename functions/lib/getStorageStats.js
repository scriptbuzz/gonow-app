"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getStorageStats = void 0;
const https_1 = require("firebase-functions/v2/https");
const admin = __importStar(require("firebase-admin"));
// Ensure admin is initialized (shared with reseed.ts usually, but safe to check)
if (admin.apps.length === 0) {
    admin.initializeApp();
}
const db = admin.firestore();
const storage = admin.storage();
exports.getStorageStats = (0, https_1.onCall)({
    timeoutSeconds: 540,
    memory: "512MiB",
    cors: true,
    region: "us-central1"
}, async (request) => {
    // Security: Only allow authenticated users with appropriate roles (Manager/Admin)
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'User must be authenticated.');
    }
    // Fetch user role from Firestore
    const userDoc = await db.collection('users').doc(request.auth.uid).get();
    const userData = userDoc.data();
    const role = userData === null || userData === void 0 ? void 0 : userData.role;
    if (role !== 'MANAGER' && role !== 'ADMINISTRATOR') {
        throw new https_1.HttpsError('permission-denied', 'Unauthorized access to system stats.');
    }
    try {
        // 1. Calculate Storage Stats (Buckets)
        const bucket = storage.bucket();
        // Note: bucket() gets the default bucket. If multiple, name must be specified.
        const [files] = await bucket.getFiles();
        const storageStats = {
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
        const firestoreStats = {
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
        const response = {
            storage: storageStats,
            firestore: firestoreStats
        };
        return response;
    }
    catch (error) {
        console.error("Error calculating storage stats:", error);
        throw new https_1.HttpsError('internal', `Failed to calculate stats: ${error.message}`);
    }
});
//# sourceMappingURL=getStorageStats.js.map