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
const storage_1 = require("@google-cloud/storage");
admin.initializeApp();
const client = new firestore_1.v1.FirestoreAdminClient();
const storage = new storage_1.Storage();
// --- Configuration ---
// Allow customization via environment variables, or default to the project ID
const getBucketName = () => {
    const bucketName = process.env.BACKUP_BUCKET;
    if (bucketName)
        return bucketName;
    // Standard Firebase project ID is available via admin.app().options.projectId
    const projectId = process.env.GCLOUD_PROJECT ||
        process.env.PROJECT_ID ||
        admin.app().options.projectId;
    if (!projectId) {
        console.error("CRITICAL: Project ID could not be determined from environment or admin app.");
        throw new Error("Could not determine Project ID.");
    }
    // Default to appspot.com which is standard for most Firebase projects.
    // If this fails, we might need projectId.firebasestorage.app or just projectId.
    const defaultBucket = `${projectId}.appspot.com`;
    console.log(`Using bucket name: ${defaultBucket} (derived from projectId: ${projectId})`);
    return defaultBucket;
};
/**
 * Scheduled export of Firestore database.
 * Runs automatically based on the schedule.
 */
exports.scheduledFirestoreExport = functions.pubsub
    .schedule("every 24 hours")
    .onRun(async (context) => {
    const projectId = process.env.GCLOUD_PROJECT || admin.instanceId().app.options.projectId;
    const databaseName = client.databasePath(projectId, "(default)");
    const bucketName = getBucketName();
    console.log(`Found project ID: ${projectId}`);
    console.log(`Exporting database ${databaseName} to bucket ${bucketName}`);
    try {
        const [response] = await client.exportDocuments({
            name: databaseName,
            outputUriPrefix: `gs://${bucketName}/backups/${new Date().toISOString()}`,
            // collectionIds: [] // Leave empty to export all collections
        });
        console.log(`Export operation initiated: ${response.name}`);
    }
    catch (err) {
        console.error(err);
        throw new Error("Export operation failed");
    }
});
/**
 * Callable function to manually trigger a backup from the UI.
 * Accessible only by ADMINs.
 */
exports.manualFirestoreExport = functions.https.onCall(async (data, context) => {
    var _a;
    // 1. Verify Authentication
    if (!context.auth) {
        throw new functions.https.HttpsError("unauthenticated", "The function must be called while authenticated.");
    }
    // 2. Verify Admin Role
    const userRef = admin.firestore().collection("users").doc(context.auth.uid);
    const userDoc = await userRef.get();
    if (!userDoc.exists || ((_a = userDoc.data()) === null || _a === void 0 ? void 0 : _a.role) !== "ADMINISTRATOR") {
        throw new functions.https.HttpsError("permission-denied", "Only Administrators can perform this action.");
    }
    const projectId = process.env.GCLOUD_PROJECT || admin.instanceId().app.options.projectId;
    const databaseName = client.databasePath(projectId, "(default)");
    const bucketName = getBucketName();
    // Use a simplified timestamp for folder name
    const timestamp = new Date().toISOString().replace(/:/g, "-");
    const outputUriPrefix = `gs://${bucketName}/backups/${timestamp}`;
    console.log(`Manual export initiated by ${context.auth.uid}`);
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
 * Returns a list of backup folders and their timestamps.
 */
exports.getBackupList = functions.https.onCall(async (data, context) => {
    var _a;
    console.log("getBackupList called");
    // 1. Auth Check
    if (!context.auth) {
        console.warn("Auth check failed: no context.auth");
        throw new functions.https.HttpsError("unauthenticated", "Auth required.");
    }
    try {
        // 2. Role Check
        const uid = context.auth.uid;
        console.log(`Verifying role for UID: ${uid}`);
        const userRef = admin.firestore().collection("users").doc(uid);
        const userDoc = await userRef.get().catch(err => {
            console.error(`Firestore get userDoc failed for ${uid}:`, err);
            throw err;
        });
        if (!userDoc.exists) {
            console.warn(`User profile not found in Firestore for UID: ${uid}`);
            throw new functions.https.HttpsError("permission-denied", "User profile not found.");
        }
        const userRole = (_a = userDoc.data()) === null || _a === void 0 ? void 0 : _a.role;
        console.log(`User ${uid} has role: [${userRole}]`);
        if (userRole !== "ADMINISTRATOR" && userRole !== "MANAGER") {
            console.warn(`Access denied: User ${uid} has role ${userRole}, expected ADMINISTRATOR or MANAGER`);
            throw new functions.https.HttpsError("permission-denied", "Admin/Manager only.");
        }
        const bucketName = getBucketName();
        console.log(`Target bucket: ${bucketName}`);
        const bucket = storage.bucket(bucketName);
        // List objects with prefix 'backups/' and delimiter '/' to get "folders"
        const [, , apiResponse] = await bucket.getFiles({
            prefix: "backups/",
            delimiter: "/",
            autoPaginate: false
        }).catch(err => {
            console.error(`GCS getFiles failed for bucket ${bucketName}:`, err);
            throw err;
        });
        const folderPrefixes = (apiResponse.prefixes || []);
        console.log(`Found ${folderPrefixes.length} backup folders.`);
        console.log(`Found ${folderPrefixes.length} backup prefixes.`);
        const folders = await Promise.all(folderPrefixes.map(async (prefix) => {
            try {
                const parts = prefix.split("/");
                const timePart = parts[1];
                // Calculate size for this folder
                const [files] = await bucket.getFiles({ prefix: prefix });
                const totalSize = files.reduce((acc, file) => {
                    const sizeStr = file.metadata.size;
                    const size = sizeStr ? parseInt(sizeStr.toString()) : 0;
                    return acc + size;
                }, 0);
                return {
                    id: timePart,
                    path: prefix,
                    date: timePart,
                    size: totalSize
                };
            }
            catch (prefixErr) {
                console.error(`Failed to process prefix ${prefix}:`, prefixErr);
                return null;
            }
        }));
        const result = folders.filter(f => f !== null);
        // Sort newest first
        return result.sort((a, b) => b.id.localeCompare(a.id));
    }
    catch (err) {
        console.error("List backups failed top-level:", err);
        throw new functions.https.HttpsError("internal", `Failed to list backups: ${err.message}`);
    }
});
/**
 * Callable function to delete a specific backup folder.
 * Accessible only by ADMINs.
 */
exports.deleteNativeBackup = functions.https.onCall(async (data, context) => {
    var _a;
    // 1. Auth Check
    if (!context.auth)
        throw new functions.https.HttpsError("unauthenticated", "Auth required.");
    // 2. Role Check
    const userRef = admin.firestore().collection("users").doc(context.auth.uid);
    const userDoc = await userRef.get();
    const role = (_a = userDoc.data()) === null || _a === void 0 ? void 0 : _a.role;
    if (!userDoc.exists || (role !== "ADMINISTRATOR" && role !== "MANAGER")) {
        throw new functions.https.HttpsError("permission-denied", "Admin/Manager only.");
    }
    const { path } = data;
    if (!path || !path.startsWith("backups/")) {
        throw new functions.https.HttpsError("invalid-argument", "Invalid backup path.");
    }
    try {
        const bucketName = getBucketName();
        const bucket = storage.bucket(bucketName);
        // Delete all files with the prefix (effectively deleting the folder)
        await bucket.deleteFiles({
            prefix: path
        });
        console.log(`Backup deleted: ${path} by ${context.auth.uid}`);
        return { success: true };
    }
    catch (err) {
        console.error("Delete backup failed:", err);
        throw new functions.https.HttpsError("internal", `Failed to delete backup: ${err.message}`);
    }
});
//# sourceMappingURL=index.js.map