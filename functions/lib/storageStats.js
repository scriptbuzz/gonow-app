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
exports.getStorageUsage = void 0;
const https_1 = require("firebase-functions/v2/https");
const monitoring_1 = require("@google-cloud/monitoring");
const admin = __importStar(require("firebase-admin"));
const client = new monitoring_1.MetricServiceClient();
exports.getStorageUsage = (0, https_1.onCall)({ cors: true }, async (request) => {
    // Basic Auth Check
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'The function must be called while authenticated.');
    }
    // Get Project ID
    // In Firebase Functions environment, GCLOUD_PROJECT is usually set.
    // If running locally or if undefined, try to get from admin app options.
    const projectId = process.env.GCLOUD_PROJECT || admin.instanceId().app.options.projectId;
    if (!projectId) {
        console.error("Project ID could not be determined.");
        throw new https_1.HttpsError('internal', 'Project ID configuration error.');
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
    // Time window: Look at the last 7 days (168 hours) to ensure we catch the daily update even if delayed.
    const now = Date.now();
    const startTime = now - (168 * 60 * 60 * 1000);
    const requestObj = {
        name: client.projectPath(projectId),
        filter: filter,
        interval: {
            startTime: { seconds: Math.floor(startTime / 1000) },
            endTime: { seconds: Math.floor(now / 1000) }
        },
        view: 'FULL'
    };
    try {
        const [timeSeries] = await client.listTimeSeries(requestObj);
        console.log(`Debug - Found ${timeSeries.length} time series.`);
        let totalBytes = 0;
        let bucketCount = 0;
        // The bucket user cares about usually contains the project ID.
        // We will look for 'gonow-web.appspot.com' or 'gonow-web.firebasestorage.app' (unlikely to be the bucket name)
        // or just 'gonow-web'.
        timeSeries.forEach(series => {
            var _a, _b, _c, _d, _e;
            // Each series represents a bucket
            if (series.points && series.points.length > 0) {
                const bucketName = ((_b = (_a = series.resource) === null || _a === void 0 ? void 0 : _a.labels) === null || _b === void 0 ? void 0 : _b.bucket_name) || '';
                // Smart filtering: Only count if it's the main bucket.
                // We know the system buckets start with 'gcf-'.
                // Let's exclude everything that starts with 'gcf-' or 'artifacts-'.
                if (bucketName.startsWith('gcf-') || bucketName.startsWith('artifacts-')) {
                    return;
                }
                // Double check if we want to be very specific
                // if (bucketName !== targetBucketName) return; 
                const latestPoint = series.points[0];
                const bytes = Number(((_c = latestPoint.value) === null || _c === void 0 ? void 0 : _c.int64Value) || 0);
                console.log(`Debug - Bucket: ${bucketName}, Bytes: ${bytes}, PointValue: ${JSON.stringify(latestPoint.value)}`);
                totalBytes += bytes;
                bucketCount++;
            }
            else {
                console.log(`Debug - Series found for ${(_e = (_d = series.resource) === null || _d === void 0 ? void 0 : _d.labels) === null || _e === void 0 ? void 0 : _e.bucket_name} but NO POINTS.`);
            }
        });
        return {
            totalBytes,
            bucketCount,
            estimated: true,
            timestamp: now,
            projectId
        };
    }
    catch (error) {
        console.error("Error fetching storage metrics:", error);
        throw new https_1.HttpsError('internal', `Failed to fetch storage usage: ${error.message}`);
    }
});
//# sourceMappingURL=storageStats.js.map