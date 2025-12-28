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
exports.deleteNativeBackup = exports.getBackupList = exports.manualFirestoreExport = exports.scheduledFirestoreExport = void 0;
const functions = __importStar(require("firebase-functions/v1"));
const admin = __importStar(require("firebase-admin"));
const firestore_1 = require("@google-cloud/firestore");
admin.initializeApp();
const client = new firestore_1.v1.FirestoreAdminClient();
// --- Configuration ---
/**
 * Helper to determine the target bucket for backups.
 * Favors configuration from admin.app().options.
 */
const getBucketName = () => {
    const bucketNameEnv = process.env.BACKUP_BUCKET;
    if (bucketNameEnv)
        return bucketNameEnv;
    // Standard Firebase project ID is available via admin.app().options.projectId
    const appOptions = admin.app().options;
    // Attempt 1: Get from storageBucket option
    if (appOptions.storageBucket) {
        console.log(`Using bucket from admin config: ${appOptions.storageBucket}`);
        return appOptions.storageBucket;
    }
    // Attempt 2: Derive from project ID
    const projectId = process.env.GCLOUD_PROJECT ||
        process.env.PROJECT_ID ||
        appOptions.projectId;
    if (!projectId) {
        console.error("CRITICAL: Project ID could not be determined from environment or admin app.");
        throw new Error("Could not determine Project ID.");
    }
    // NEW DEFAULT: Use .firebasestorage.app as it is common for newer projects (like this one)
    // We will attempt to list logs for both later if this fails, but for now we trust the SDK config.
    const defaultBucket = `${projectId}.firebasestorage.app`;
    console.log(`Using derived bucket name: ${defaultBucket} (projectId: ${projectId})`);
    return defaultBucket;
};
/**
 * Scheduled export of Firestore database.
 * Runs automatically based on the schedule.
 */
exports.scheduledFirestoreExport = functions.pubsub
    .schedule("every 24 hours")
    .onRun(async (context) => {
    const projectId = process.env.GCLOUD_PROJECT || admin.app().options.projectId;
    if (!projectId)
        throw new Error("Could not determine Project ID for scheduled export.");
    const databaseName = client.databasePath(projectId, "(default)");
    const bucketName = getBucketName();
    console.log(`Scheduled export: Project ID ${projectId}, Bucket ${bucketName}`);
    try {
        const [response] = await client.exportDocuments({
            name: databaseName,
            outputUriPrefix: `gs://${bucketName}/backups/${new Date().toISOString()}`,
        });
        console.log(`Export operation initiated: ${response.name}`);
    }
    catch (err) {
        console.error("Scheduled export failed:", err);
        throw new Error("Export operation failed");
    }
});
/**
 * Callable function to manually trigger a backup from the UI.
 * Accessible by ADMINISTRATOR and MANAGER.
 */
exports.manualFirestoreExport = functions.https.onCall(async (data, context) => {
    var _a;
    if (!context.auth)
        throw new functions.https.HttpsError("unauthenticated", "Auth required.");
    const userRef = admin.firestore().collection("users").doc(context.auth.uid);
    const userDoc = await userRef.get();
    const role = (_a = userDoc.data()) === null || _a === void 0 ? void 0 : _a.role;
    if (!userDoc.exists || (role !== "ADMINISTRATOR" && role !== "MANAGER")) {
        throw new functions.https.HttpsError("permission-denied", "Only Admins/Managers can perform this action.");
    }
    const projectId = process.env.GCLOUD_PROJECT || admin.app().options.projectId;
    if (!projectId)
        throw new Error("Could not determine Project ID.");
    const databaseName = client.databasePath(projectId, "(default)");
    const bucketName = getBucketName();
    const timestamp = new Date().toISOString().replace(/:/g, "-");
    const outputUriPrefix = `gs://${bucketName}/backups/${timestamp}`;
    console.log(`Manual export by ${context.auth.uid} (Role: ${role}) to ${outputUriPrefix}`);
    try {
        const [response] = await client.exportDocuments({
            name: databaseName,
            outputUriPrefix: outputUriPrefix,
        });
        return {
            operation: response.name,
            folder: outputUriPrefix
        };
    }
    catch (err) {
        console.error("Manual export failed:", err);
        throw new functions.https.HttpsError("internal", `Backup operation failed: ${err.message}`);
    }
});
/**
 * Callable function to list available backups.
 */
exports.getBackupList = functions.https.onCall(async (data, context) => {
    var _a;
    if (!context.auth)
        throw new functions.https.HttpsError("unauthenticated", "Auth required.");
    try {
        const uid = context.auth.uid;
        const userRef = admin.firestore().collection("users").doc(uid);
        const userDoc = await userRef.get();
        const userRole = (_a = userDoc.data()) === null || _a === void 0 ? void 0 : _a.role;
        if (!userDoc.exists || (userRole !== "ADMINISTRATOR" && userRole !== "MANAGER")) {
            console.warn(`Denied backup list to user ${uid} with role ${userRole}`);
            throw new functions.https.HttpsError("permission-denied", "Insufficient permissions.");
        }
        const bucketName = getBucketName();
        // Use admin.storage() to ensure we use the correct auth context
        const bucket = admin.storage().bucket(bucketName);
        console.log(`Listing backups for user ${uid} (${userRole}) in bucket ${bucketName}`);
        const [, , apiResponse] = await bucket.getFiles({
            prefix: "backups/",
            delimiter: "/",
            autoPaginate: false
        }).catch(err => {
            console.error(`GCS getFiles failed for bucket ${bucketName}. Suffix check might be needed.`, err);
            throw err;
        });
        // @ts-ignore
        const folderPrefixes = (apiResponse.prefixes || []);
        const folders = await Promise.all(folderPrefixes.map(async (prefix) => {
            try {
                const parts = prefix.split("/");
                const timePart = parts[1];
                // Calculate size
                const [files] = await bucket.getFiles({ prefix: prefix });
                const totalSize = files.reduce((acc, file) => {
                    const sizeStr = file.metadata.size;
                    return acc + (sizeStr ? parseInt(sizeStr.toString()) : 0);
                }, 0);
                return { id: timePart, path: prefix, date: timePart, size: totalSize };
            }
            catch (err) {
                console.error(`Skipping prefix ${prefix} due to error:`, err);
                return null;
            }
        }));
        const result = folders.filter(f => f !== null);
        return result.sort((a, b) => ((b === null || b === void 0 ? void 0 : b.id) || "").localeCompare((a === null || a === void 0 ? void 0 : a.id) || ""));
    }
    catch (err) {
        console.error("getBackupList exception:", err);
        throw new functions.https.HttpsError("internal", `Server Error: ${err.message}`);
    }
});
/**
 * Callable function to delete a specific backup folder.
 */
exports.deleteNativeBackup = functions.https.onCall(async (data, context) => {
    var _a;
    if (!context.auth)
        throw new functions.https.HttpsError("unauthenticated", "Auth required.");
    const userRef = admin.firestore().collection("users").doc(context.auth.uid);
    const userDoc = await userRef.get();
    const role = (_a = userDoc.data()) === null || _a === void 0 ? void 0 : _a.role;
    if (!userDoc.exists || (role !== "ADMINISTRATOR" && role !== "MANAGER")) {
        throw new functions.https.HttpsError("permission-denied", "Insufficient permissions.");
    }
    const { path } = data;
    if (!path || !path.startsWith("backups/"))
        throw new functions.https.HttpsError("invalid-argument", "Invalid path.");
    try {
        const bucketName = getBucketName();
        const bucket = admin.storage().bucket(bucketName);
        await bucket.deleteFiles({ prefix: path });
        console.log(`Backup deleted: ${path} by ${context.auth.uid}`);
        return { success: true };
    }
    catch (err) {
        console.error("Delete backup failed:", err);
        throw new functions.https.HttpsError("internal", `Delete failed: ${err.message}`);
    }
});
//# sourceMappingURL=index.js.map