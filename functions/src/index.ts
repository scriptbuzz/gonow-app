import * as functions from "firebase-functions/v1";
import * as admin from "firebase-admin";
import { v1 } from "@google-cloud/firestore";
import { Storage } from "@google-cloud/storage";

admin.initializeApp();

const client = new v1.FirestoreAdminClient();
const storage = new Storage();

// --- Configuration ---
// Allow customization via environment variables, or default to the project ID
const getBucketName = () => {
    const bucketName = process.env.BACKUP_BUCKET;
    if (bucketName) return bucketName;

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
export const scheduledFirestoreExport = functions.pubsub
    .schedule("every 24 hours")
    .onRun(async (context: functions.EventContext) => {
        const projectId = process.env.GCLOUD_PROJECT || admin.instanceId().app.options.projectId;
        const databaseName = client.databasePath(projectId!, "(default)");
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
        } catch (err) {
            console.error(err);
            throw new Error("Export operation failed");
        }
    });

/**
 * Callable function to manually trigger a backup from the UI.
 * Accessible only by ADMINs.
 */
export const manualFirestoreExport = functions.https.onCall(async (data: any, context: functions.https.CallableContext) => {
    // 1. Verify Authentication
    if (!context.auth) {
        throw new functions.https.HttpsError(
            "unauthenticated",
            "The function must be called while authenticated."
        );
    }

    // 2. Verify Admin Role
    const userRef = admin.firestore().collection("users").doc(context.auth.uid);
    const userDoc = await userRef.get();

    if (!userDoc.exists || userDoc.data()?.role !== "ADMINISTRATOR") {
        throw new functions.https.HttpsError(
            "permission-denied",
            "Only Administrators can perform this action."
        );
    }

    const projectId = process.env.GCLOUD_PROJECT || admin.instanceId().app.options.projectId;
    const databaseName = client.databasePath(projectId!, "(default)");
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
    } catch (err: any) {
        console.error("Manual export failed:", err);
        throw new functions.https.HttpsError("internal", `Backup operation failed: ${err.message}`);
    }
});

/**
 * Callable function to list available backups.
 * Returns a list of backup folders and their timestamps.
 */
export const getBackupList = functions.https.onCall(async (data: any, context: functions.https.CallableContext) => {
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

        const userRole = userDoc.data()?.role;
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

        const folderPrefixes = (apiResponse.prefixes || []) as string[];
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
            } catch (prefixErr) {
                console.error(`Failed to process prefix ${prefix}:`, prefixErr);
                return null;
            }
        }));

        const result = folders.filter(f => f !== null) as any[];

        // Sort newest first
        return result.sort((a, b) => b.id.localeCompare(a.id));

    } catch (err: any) {
        console.error("List backups failed top-level:", err);
        throw new functions.https.HttpsError("internal", `Failed to list backups: ${err.message}`);
    }
});

/**
 * Callable function to delete a specific backup folder.
 * Accessible only by ADMINs.
 */
export const deleteNativeBackup = functions.https.onCall(async (data: { path: string }, context: functions.https.CallableContext) => {
    // 1. Auth Check
    if (!context.auth) throw new functions.https.HttpsError("unauthenticated", "Auth required.");

    // 2. Role Check
    const userRef = admin.firestore().collection("users").doc(context.auth.uid);
    const userDoc = await userRef.get();
    const role = userDoc.data()?.role;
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

    } catch (err: any) {
        console.error("Delete backup failed:", err);
        throw new functions.https.HttpsError("internal", `Failed to delete backup: ${err.message}`);
    }
});
