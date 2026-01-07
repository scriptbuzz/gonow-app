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

    // Filter for total bytes in GCS buckets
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

        timeSeries.forEach(series => {
            // Each series represents a bucket
            if (series.points && series.points.length > 0) {
                // Points are typically returned most recent first
                const latestPoint = series.points[0];
                // int64Value is a string in JS, convert to number (safe for storage sizes < 9PB in this context)
                const bytes = Number(latestPoint.value?.int64Value || 0);

                // Log bucket name and value for debugging
                const bucketName = series.resource?.labels?.bucket_name || 'unknown';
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
