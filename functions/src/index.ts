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

    // Try to get project ID from multiple sources
    const projectId = process.env.GCLOUD_PROJECT ||
        (process.env.FIREBASE_CONFIG ? JSON.parse(process.env.FIREBASE_CONFIG).projectId : null) ||
        admin.instanceId().app.options.projectId;

    if (!projectId) {
        throw new Error("Could not determine Project ID.");
    }

    // Default to firebasestorage.app which is standard for Firebase projects
    return `${projectId}.firebasestorage.app`;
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
    // 1. Auth Check
    if (!context.auth) throw new functions.https.HttpsError("unauthenticated", "Auth required.");

    // 2. Role Check
    const userRef = admin.firestore().collection("users").doc(context.auth.uid);
    const userDoc = await userRef.get();
    if (!userDoc.exists || userDoc.data()?.role !== "ADMINISTRATOR") {
        throw new functions.https.HttpsError("permission-denied", "Admin only.");
    }

    try {
        const bucketName = getBucketName();
        const bucket = storage.bucket(bucketName);

        // List objects with prefix 'backups/' and delimiter '/' to get "folders"
        const [, , apiResponse] = await bucket.getFiles({
            prefix: "backups/",
            delimiter: "/",
            autoPaginate: false // We just want the top-level folders
        });

        // The 'prefixes' array in apiResponse contains the "subdirectories"
        // @ts-ignore - Google Cloud types can be tricky with delimiters
        const folderPrefixes = (apiResponse.prefixes || []) as string[];

        const folders = await Promise.all(folderPrefixes.map(async (prefix) => {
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
        }));

        // Sort newest first
        return folders.sort((a, b) => b.id.localeCompare(a.id));

    } catch (err: any) {
        console.error("List backups failed:", err);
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
    if (!userDoc.exists || userDoc.data()?.role !== "ADMINISTRATOR") {
        throw new functions.https.HttpsError("permission-denied", "Admin only.");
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
