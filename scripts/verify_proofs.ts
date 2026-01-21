import { Storage } from '@google-cloud/storage';
import * as fs from 'fs';
import * as path from 'path';

// 1. Initialize Storage directly
const serviceAccountPath = path.resolve(process.cwd(), 'service-account.json');

if (!fs.existsSync(serviceAccountPath)) {
    console.error('Service account file not found at:', serviceAccountPath);
    process.exit(1);
}

// Ensure strict verification
console.log("🔍 Verifying Proof Images in Storage (via @google-cloud/storage)...");

async function verifyProofs() {
    try {
        const storage = new Storage({ keyFilename: serviceAccountPath });

        // List all buckets
        console.log("➡️  Listing buckets...");
        const [buckets] = await storage.getBuckets();

        if (buckets.length === 0) {
            console.error("❌ No buckets found for this project.");
            return;
        }

        console.log(`📦 Found ${buckets.length} buckets:`);
        buckets.forEach(b => console.log(`   - ${b.name}`));

        // Pick the first bucket that looks like a defaults
        // Preference: contains 'gonow'
        const bucket = buckets.find(b => b.name.includes('gonow')) || buckets[0];
        console.log(`\n➡️  Inspecting bucket: ${bucket.name}`);

        // List files with 'proofs/' prefix
        const [files] = await bucket.getFiles({ prefix: 'proofs/' });

        console.log(`\n📂 Found ${files.length} total files in 'proofs/' folder.`);

        if (files.length === 0) {
            console.error("❌ No proof images found in this bucket.");
            return;
        }

        // Sort by time (newest first)
        const sortedFiles = files.sort((a, b) => {
            const timeA = new Date(a.metadata.timeCreated || 0).getTime();
            const timeB = new Date(b.metadata.timeCreated || 0).getTime();
            return timeB - timeA;
        });

        console.log("\n📄 Latest 5 Proof Images:");
        sortedFiles.slice(0, 5).forEach(f => {
            console.log(` - ${f.name} (${f.metadata.contentType}) [${f.metadata.timeCreated}]`);
        });

        console.log("\n✅ Verification Successful: Proof images are present.");

    } catch (e: any) {
        console.error("❌ Fatal Error:", e);
        if (e.code === 'MODULE_NOT_FOUND') {
            console.error("Please ensure @google-cloud/storage is installed.");
        }
    }
}

verifyProofs();
