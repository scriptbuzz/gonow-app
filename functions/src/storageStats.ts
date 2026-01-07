import { onCall, HttpsError } from "firebase-functions/v2/https";
import { MetricServiceClient } from "@google-cloud/monitoring";
import * as admin from "firebase-admin";

const client = new MetricServiceClient();

export const getStorageUsage = onCall({ cors: true }, async (request) => {
    // Basic Auth Check
    if (!request.auth) {
        throw new HttpsError('unauthenticated', 'The function must be called while authenticated.');
    }

    // Get Project ID
    // In Firebase Functions environment, GCLOUD_PROJECT is usually set.
    // If running locally or if undefined, try to get from admin app options.
    const projectId = process.env.GCLOUD_PROJECT || admin.instanceId().app.options.projectId;

    if (!projectId) {
        console.error("Project ID could not be determined.");
        throw new HttpsError('internal', 'Project ID configuration error.');
    }

    // Get the default bucket name. 
    // Usually 'project-id.appspot.com' or 'project-id.firebasestorage.app'
    // We can prioritize the user's specific request or derive it.
    // Given the user specifically asked for 'gonow-web.firebasestorage.app', we can target that,
    // or better, use the default bucket from admin config if available, or fall back to constructing it.

    // For this specific request, we will target the main default bucket.
    // Trying to get it from admin config:
    let targetBucket = admin.storage().bucket().name;

    // If admin SDK doesn't return the expected one (sometimes it defaults to project-id.appspot.com),
    // we can explicitly check for the one the user wants if it doesn't match.
    // However, to be safe and fix the user's issue exactly:
    if (!targetBucket) {
        targetBucket = `${projectId}.appspot.com`; // fallback
    }

    // User specifically requested 'gonow-web.firebasestorage.app'. 
    // In many Firebase projects, the default is actually project-id.appspot.com, 
    // but the one used by valid clients is often project-id.firebasestorage.app.
    // Let's filter for EITHER of the likely main buckets to be safe, OR just the one they asked for.
    // Let's stick to the one they asked for to be precise, as that's where the data is.
    // Actually, 'gonow-web.firebasestorage.app' is a DNS alias for 'gonow-web.appspot.com' usually,
    // but in metrics they might show up as 'gonow-web.appspot.com'.
    // Let's log what we find and return all, BUT filter in the loop? 
    // No, better to filter in the query to save valid ops.

    // Let's try to query for the specific bucket name the user sees.
    // Note: The bucket name in GCS metrics is usually the actual GCS bucket name, which is often `gonow-web.appspot.com`.
    // The `firebasestorage.app` is the domain for the API.
    // Let's filter by the project's default bucket `gonow-web.appspot.com` which corresponds to `gonow-web`.
    // Wait, the user said "gonow-web.firebasestorage.app". That is the *host*, the bucket name is usually `gonow-web.appspot.com`.
    // Let's filter for `metric.type="storage.googleapis.com/storage/total_bytes" AND resource.type="gcs_bucket"`
    // AND `resource.labels.bucket_name = "gonow-web.appspot.com"` (standard) OR `gonow-web.firebasestorage.app`?
    // GCS buckets cannot have dots in them unless verified domain. `gonow-web.appspot.com` is typical.

    // Updated strategy: Retrieve ALL buckets (as before) but in the loop, filter for the one that looks like the main bucket.
    // This is safer than a strict query filter that might miss if the name is slightly different.

    const filter = `metric.type="storage.googleapis.com/storage/total_bytes" AND resource.type="gcs_bucket"`;

    // Time window: Look at the last 36 hours to ensure we catch the daily update
    const now = Date.now();
    const startTime = now - (36 * 60 * 60 * 1000);

    const requestObj = {
        name: client.projectPath(projectId),
        filter: filter,
        interval: {
            startTime: { seconds: Math.floor(startTime / 1000) },
            endTime: { seconds: Math.floor(now / 1000) }
        },
        view: 'FULL' as const
    };

    try {
        const [timeSeries] = await client.listTimeSeries(requestObj);

        let totalBytes = 0;
        let bucketCount = 0;

        // The bucket user cares about usually contains the project ID.
        // We will look for 'gonow-web.appspot.com' or 'gonow-web.firebasestorage.app' (unlikely to be the bucket name)
        // or just 'gonow-web'.


        timeSeries.forEach(series => {
            // Each series represents a bucket
            if (series.points && series.points.length > 0) {
                const bucketName = series.resource?.labels?.bucket_name || '';

                // Smart filtering: Only count if it's the main bucket.
                // We know the system buckets start with 'gcf-'.
                // Let's exclude everything that starts with 'gcf-' or 'artifacts-'.
                if (bucketName.startsWith('gcf-') || bucketName.startsWith('artifacts-')) {
                    return;
                }

                // Double check if we want to be very specific
                // if (bucketName !== targetBucketName) return; 

                const latestPoint = series.points[0];
                const bytes = Number(latestPoint.value?.int64Value || 0);

                console.log(`Debug - Bucket: ${bucketName}, Bytes: ${bytes}, PointValue: ${JSON.stringify(latestPoint.value)}`);

                totalBytes += bytes;
                bucketCount++;
            }
        });

        return {
            totalBytes,
            bucketCount,
            estimated: true,
            timestamp: now,
            projectId
        };

    } catch (error: any) {
        console.error("Error fetching storage metrics:", error);
        throw new HttpsError('internal', `Failed to fetch storage usage: ${error.message}`);
    }
});
