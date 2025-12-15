import admin from 'firebase-admin';
import * as fs from 'fs';
import * as path from 'path';

const serviceAccountPath = path.resolve(process.cwd(), 'service-account.json');

if (!fs.existsSync(serviceAccountPath)) {
    console.error('Service account file not found at:', serviceAccountPath);
    process.exit(1);
}

const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));

if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        storageBucket: 'gonow-web.firebasestorage.app'
    });
}

const db = admin.firestore();
const storage = admin.storage();

// Helper to upload file to Firebase Storage
async function uploadMockProof(routeId: string, destId: string, customerName: string, dateStr: string, dateObj: Date): Promise<string> {
    const bucket = storage.bucket();

    // Structure: proofs/year=YYYY/month=MM/day=DD/{routeId}_{destId}_{timestamp}.png
    const year = dateObj.getFullYear();
    const month = (dateObj.getMonth() + 1).toString().padStart(2, '0');
    const day = dateObj.getDate().toString().padStart(2, '0');

    // Hive-style partitioning optimized for Big Data Analysis
    const fileName = `route_${routeId}_dest_${destId}_${Date.now()}.png`;
    const filePath = `proofs/year=${year}/month=${month}/day=${day}/${fileName}`;

    const file = bucket.file(filePath);

    // FETCH REAL IMAGE FROM PLACEHOLDER SERVICE
    // This ensures a valid, renderable PNG file is stored.
    const safeName = encodeURIComponent(customerName.substring(0, 20)); // Truncate for URL safety
    const imageUrl = `https://placehold.co/600x400/png?text=${safeName}+Verified`;

    const response = await fetch(imageUrl);
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const token = Math.random().toString(36).substring(2) + Math.random().toString(36).substring(2); // Simple random token

    await file.save(buffer, {
        metadata: {
            contentType: 'image/png',
            metadata: {
                firebaseStorageDownloadTokens: token // Important: This enables the public token-based access modeled by Client SDKs
            }
        },
        public: true // Make public on GCS level as fallback? Not strictly needed if token works, but harmless.
    });

    // Construct public URL with token
    return `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(filePath)}?alt=media&token=${token}`;
}

// Generate UID like 'bayxYL7dQ0f24f4NYm8p39HVjvq2' (28 chars)
function generateUID(length: number = 28): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
}

// User Configuration
const usersToSeed = [
    // 1 Admin
    {
        uid: generateUID(),
        email: 'admin@thewarehouse.com',
        name: 'System Administrator',
        password: 'Felfel7elo',
        phoneNumber: '',
        role: 'ADMINISTRATOR'
    },
    // 2 Managers (Includes 'manager@' + Arabic Name)
    {
        uid: generateUID(),
        email: 'manager@thewarehouse.com',
        name: 'Manager',
        password: 'Felfel7elo',
        phoneNumber: '',
        role: 'MANAGER'
    },
    {
        uid: generateUID(),
        email: 'laila@thewarehouse.com',
        name: 'Laila Al-Mansour',
        password: 'Felfel7elo',
        phoneNumber: '',
        role: 'MANAGER'
    },
    // 5 Employees (Includes 'khalil@' + Arabic Names)
    {
        uid: generateUID(),
        email: 'khalil@thewarehouse.com',
        name: 'Khalil Adel',
        password: 'Felfel7elo',
        phoneNumber: '',
        role: 'EMPLOYEE'
    },
    {
        uid: generateUID(),
        email: 'ahmed@thewarehouse.com',
        name: 'Ahmed Yassin',
        password: 'Felfel7elo',
        phoneNumber: '',
        role: 'EMPLOYEE'
    },
    {
        uid: generateUID(),
        email: 'sara@thewarehouse.com',
        name: 'Sara Kareem',
        password: 'Felfel7elo',
        phoneNumber: '',
        role: 'EMPLOYEE'
    },
    {
        uid: generateUID(),
        email: 'yousef@thewarehouse.com',
        name: 'Yousef Nabil',
        password: 'Felfel7elo',
        phoneNumber: '',
        role: 'EMPLOYEE'
    },
    {
        uid: generateUID(),
        email: 'noor@thewarehouse.com',
        name: 'Noor Salameh',
        password: 'Felfel7elo',
        phoneNumber: '',
        role: 'EMPLOYEE'
    }
];

const CUSTOMERS = [
    {
        name: 'Miles Supermarket',
        address: 'Mecca Street',
        city: 'Amman',
        region: 'West Amman',
        contactName: 'Fadi Jaber',
        phone1: '+96265510001',
        phone2: '+962795551001',
        geoLocation: 'https://maps.google.com/?q=31.9632,35.9304',
        coordinates: { lat: 31.9632, lng: 35.9304 },
        color: 'blue'
    },
    {
        name: 'Rex Bakery',
        address: 'Rainbow Street',
        city: 'Amman',
        region: 'Jabal Amman',
        contactName: 'Mahmoud Abbas',
        phone1: '+96264620002',
        geoLocation: 'https://maps.google.com/?q=31.9500,35.9333',
        coordinates: { lat: 31.9500, lng: 35.9333 },
        color: 'orange'
    },
    {
        name: 'Safeway',
        address: '7th Circle',
        city: 'Amman',
        region: 'Seventh Circle',
        contactName: 'Rania Obeidat',
        phone1: '+96265850003',
        phone2: '+962775552003',
        geoLocation: 'https://maps.google.com/?q=31.9550,35.8950',
        coordinates: { lat: 31.9550, lng: 35.8950 },
        color: 'red'
    },
    {
        name: 'Qabalan Bakery',
        address: 'Madina Munawara St',
        city: 'Amman',
        region: 'Tla Al Ali',
        contactName: 'Khaled Qabalan',
        phone1: '+96265660004',
        geoLocation: 'https://maps.google.com/?q=31.9800,35.8900',
        coordinates: { lat: 31.9800, lng: 35.8900 },
        color: 'amber'
    },
    {
        name: 'Mukhtar Supermarket',
        address: 'Sport City Circle',
        city: 'Amman',
        region: 'Sport City',
        contactName: 'Samir Khalil',
        phone1: '+96265150005',
        geoLocation: 'https://maps.google.com/?q=31.9900,35.9100',
        coordinates: { lat: 31.9900, lng: 35.9100 },
        color: 'green'
    },
    {
        name: 'Yassir Supermarket',
        address: 'Gardens Street',
        city: 'Amman',
        region: 'Gardens',
        contactName: 'Yassir Al-Hajj',
        phone1: '+96265690006',
        phone2: '+962785553006',
        geoLocation: 'https://maps.google.com/?q=31.9750,35.8980',
        coordinates: { lat: 31.9750, lng: 35.8980 },
        color: 'emerald'
    },
    {
        name: 'Centro Stores',
        address: 'Abdoun Circle',
        city: 'Amman',
        region: 'Abdoun',
        contactName: 'Layla Naber',
        phone1: '+96265920007',
        geoLocation: 'https://maps.google.com/?q=31.9480,35.8880',
        coordinates: { lat: 31.9480, lng: 35.8880 },
        color: 'purple'
    },
    {
        name: 'Cozmo',
        address: '7th Circle',
        city: 'Amman',
        region: 'Sweifieh',
        contactName: 'George Khoury',
        phone1: '+96265800008',
        phone2: '+962796664008',
        geoLocation: 'https://maps.google.com/?q=31.9560,35.8600',
        coordinates: { lat: 31.9560, lng: 35.8600 },
        color: 'indigo'
    },
    {
        name: 'Carrefour',
        address: 'City Mall',
        city: 'Amman',
        region: 'Dabouq',
        contactName: 'Mall Manager',
        phone1: '+96265800009',
        geoLocation: 'https://maps.google.com/?q=31.9800,35.8400',
        coordinates: { lat: 31.9800, lng: 35.8400 },
        color: 'blue'
    },
    {
        name: 'Family Basket',
        address: 'Taj Mall',
        city: 'Amman',
        region: 'Abdoun',
        contactName: 'Branch Manager',
        phone1: '+96265920010',
        geoLocation: 'https://maps.google.com/?q=31.9400,35.8900',
        coordinates: { lat: 31.9400, lng: 35.8900 },
        color: 'rose'
    },
    {
        name: 'Crumz Bakery',
        address: 'Abdoun',
        city: 'Amman',
        region: 'Abdoun',
        contactName: 'Head Baker',
        phone1: '+96265920011',
        geoLocation: 'https://maps.google.com/?q=31.9450,35.8850',
        coordinates: { lat: 31.9450, lng: 35.8850 },
        color: 'orange'
    },
    {
        name: 'Paradise Bakery',
        address: 'Khalda',
        city: 'Amman',
        region: 'Khalda',
        contactName: 'Sales Manager',
        phone1: '+96265500012',
        geoLocation: 'https://maps.google.com/?q=31.9950,35.8500',
        coordinates: { lat: 31.9950, lng: 35.8500 },
        color: 'amber'
    },
    {
        name: 'Al-Sufara Bakery',
        address: 'Sweifieh',
        city: 'Amman',
        region: 'Sweifieh',
        contactName: 'Abu Ahmad',
        phone1: '+96265800013',
        geoLocation: 'https://maps.google.com/?q=31.9580,35.8620',
        coordinates: { lat: 31.9580, lng: 35.8620 },
        color: 'yellow'
    },
    {
        name: 'Kareem Hypermarket',
        address: 'Marj Al Hamam',
        city: 'Amman',
        region: 'Marj Al Hamam',
        contactName: 'Kareem Owner',
        phone1: '+96265700014',
        geoLocation: 'https://maps.google.com/?q=31.9000,35.8800',
        coordinates: { lat: 31.9000, lng: 35.8800 },
        color: 'teal'
    }
];

// Dynamically filter employees to exclude Administrators from business tasks
// Use email to find specific seeded users if needed, or filter by role.
const EMPLOYEES = usersToSeed
    .filter(u => u.role === 'EMPLOYEE') // Only EMPLOYEES get routes
    .map(u => u.uid);

const APP_ISSUES = [
    {
        description: "App crashes when trying to upload a photo of the delivery.",
        severity: "HIGH",
        status: "PENDING"
    },
    {
        description: "Map pin is slightly off for Rex Bakery location.",
        severity: "LOW",
        status: "CLOSED",
        developerComment: "Fixed coordinates in the database."
    },
    {
        description: "Cannot change language to Arabic on the login screen.",
        severity: "MEDIUM",
        status: "PENDING"
    },
    {
        description: "Battery drain is very high when using GPS tracking.",
        severity: "MEDIUM",
        status: "PENDING"
    },
    {
        description: "Sync failed when internet connection was weak.",
        severity: "HIGH",
        status: "CLOSED",
        developerComment: "Implemented offline persistence."
    },
    {
        description: "Font size is too small on my tablet.",
        severity: "LOW",
        status: "PENDING"
    }
];

function addDays(date: Date, days: number): Date {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
}

function generateTicketNumber() {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `TKT-${timestamp}${random}`;
}

async function seedFirestore() {
    console.log('\n=============================================');
    console.log('🚀  STARTING DATABASE SEEDING (UPDATED RULES)');
    console.log('=============================================\n');

    // 0. CLEAR EXISTING DATA
    console.log('🧹  Clearing existing data...');
    console.log('---------------------------------------------');

    // Clear Storage Bucket (proofs/)
    try {
        const bucket = storage.bucket();
        await bucket.deleteFiles({ prefix: 'proofs/' });
        console.log('   🗑️  Cleared proofs/ from Storage.');
    } catch (err) {
        console.warn('   ⚠️  Warning: Could not clear storage bucket (check permissions or existence):', err);
    }

    const collectionsToClear = ['users', 'customers', 'categories', 'routes', 'app_issues'];

    for (const collectionName of collectionsToClear) {
        const snapshot = await db.collection(collectionName).get();
        if (snapshot.size === 0) {
            console.log(`   🔹 Collection ${collectionName} is already empty.`);
            continue;
        }

        const batchSize = 500;
        const batches = [];
        let currentBatch = db.batch();
        let count = 0;

        snapshot.docs.forEach((doc) => {
            currentBatch.delete(doc.ref);
            count++;
            if (count % batchSize === 0) {
                batches.push(currentBatch.commit());
                currentBatch = db.batch();
            }
        });

        if (count % batchSize !== 0) {
            batches.push(currentBatch.commit());
        }

        await Promise.all(batches);
        console.log(`   ✅ Cleared ${count} documents from ${collectionName}.`);
    }
    console.log('   ✨ Data clearing complete.\n');

    // 1. SEED USERS
    console.log('👤  Seeding Users...');
    console.log('---------------------------------------------');

    // List of emails we are seeding to compare later for cleanup
    const seededEmails = new Set(usersToSeed.map(u => u.email));

    for (const user of usersToSeed) {
        let finalUid = user.uid;
        try {
            await admin.auth().createUser({
                uid: user.uid,
                email: user.email,
                emailVerified: true,
                password: user.password,
                displayName: user.name,
                disabled: false
            });
            console.log(`   ✅ Created Auth user: ${user.email}`);
        } catch (error: any) {
            // Handle existing user
            if (error.code === 'auth/email-already-exists') {
                try {
                    // Forcefully DELETE existing user to ensure new Random UID is used
                    const existingUser = await admin.auth().getUserByEmail(user.email);
                    await admin.auth().deleteUser(existingUser.uid);
                    console.log(`      🗑️  Deleted existing user ${user.email} (${existingUser.uid}) to enforce new rules.`);

                    // Re-create with new random UID
                    await admin.auth().createUser({
                        uid: user.uid,
                        email: user.email,
                        emailVerified: true,
                        password: user.password,
                        displayName: user.name,
                        disabled: false
                    });
                    console.log(`   ✅ Re-created Auth user: ${user.email} with new UID: ${user.uid}`);
                } catch (e) { console.error('Error recreating user', e); }
            } else if (error.code === 'auth/uid-already-exists') {
                // Should not happen with random UIDs, but handle it
                console.warn(`   ⚠️  Collision for UID ${user.uid}. Skipping.`);
            }
        }

        try {
            await db.collection('users').doc(finalUid).set({
                id: finalUid,
                name: user.name,
                email: user.email,
                phoneNumber: user.phoneNumber,
                role: user.role,
                createdAt: admin.firestore.FieldValue.serverTimestamp()
            }, { merge: true });
            console.log(`   ✅ Synced Firestore profile: ${user.email}`);
        } catch (error) {
            console.error(`   ❌ Error syncing Firestore:`, error);
        }
    }

    // SYNC AUTH USERS (DELETE EXTRANEOUS)
    console.log('   🔄 Syncing Auth Users (Cleanup)...');
    try {
        const listUsersResult = await admin.auth().listUsers(1000);
        for (const userRecord of listUsersResult.users) {
            if (userRecord.email && !seededEmails.has(userRecord.email)) {
                await admin.auth().deleteUser(userRecord.uid);
                console.log(`      🗑️  Deleted extraneous Auth user: ${userRecord.email}`);
            }
        }
    } catch (e) {
        console.error('   ⚠️  Error syncing auth users:', e);
    }

    console.log('   ✨ Users seeding complete.\n');

    // 2. SEED CUSTOMERS
    console.log('🏢  Seeding Customers...');
    console.log('---------------------------------------------');

    const custBatch = db.batch();
    for (const cust of CUSTOMERS) {
        const ref = db.collection('customers').doc();
        const custId = ref.id;
        (cust as any).id = custId;
        custBatch.set(ref, { ...cust, id: custId });
        console.log(`   🔹 Prepared customer: ${cust.name}`);
    }
    await custBatch.commit();
    console.log('   ✨ Customers seeding complete.\n');

    // 2.5 SEED DELIVERY CONFIG (WAREHOUSE)
    console.log('⚙️  Seeding Delivery Configuration...');
    console.log('---------------------------------------------');
    const configRef = db.collection('config').doc('settings');
    await configRef.set({
        warehouseLocation: {
            name: 'Main Distribution Center',
            coordinates: { lat: 31.9566, lng: 35.9457 },
            geoLocation: 'https://maps.google.com/?q=31.9566,35.9457'
        }
    }, { merge: true });
    console.log('   ✨ Delivery Configuration seeded.\n');

    // 3. SEED ROUTES (Last 4 Days)
    console.log('📋  Seeding Routes (One per Employee/Day, 4 Days Window)...');
    console.log('---------------------------------------------');

    const routeBatch = db.batch();
    const startDate = new Date();
    startDate.setHours(0, 0, 0, 0);

    let taskCount = 0;
    let imageCount = 0;

    let todayDateStrForCounter = '';
    let todayFinalCount = 0;

    // RANGE: -3 days to 0 days (4 days total)
    for (let day = -3; day <= 0; day++) {
        const date = addDays(startDate, day);

        // SKIP FRIDAYS (Weekend)
        if (date.getDay() === 5) {
            console.log(`   Skipping Friday: ${date.toDateString()}`);
            continue;
        }

        const year = date.getFullYear().toString().slice(-2);
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const dayStr = date.getDate().toString().padStart(2, '0');
        const idDatePart = `${year}${month}${dayStr}`;

        let dailyCount = 0; // Reset count for this day

        for (const empId of EMPLOYEES) {
            // ALWAYS CREATE A ROUTE FOR EACH EMPLOYEE ON WORKDAYS
            dailyCount++;
            const routeId = `${idDatePart}.${dailyCount}`;

            if (day === 0) {
                todayDateStrForCounter = idDatePart;
                todayFinalCount = dailyCount;
            }

            const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: '2-digit' }).replace(/ /g, '.').replace(/,/g, '');

            const shuffledCustomers = [...CUSTOMERS].sort(() => 0.5 - Math.random());
            const stopCount = Math.floor(Math.random() * 6) + 3; // 3 to 8 stops
            const selectedCustomers = shuffledCustomers.slice(0, stopCount);

            let destinations = [];
            const priorities = ['Low', 'Medium', 'High'];
            const priority = priorities[Math.floor(Math.random() * priorities.length)];

            const taskId = `route-${empId}-${day}-${Math.random().toString(36).substr(2, 5)}`;

            const buildDestinations = async () => {
                const dests = [];
                for (const customer of selectedCustomers) {
                    const destId = Math.random().toString(36).substr(2, 9);

                    // Logic: 40% chance to attach image -> Marked as Completed
                    const shouldAttachImage = Math.random() < 0.40;

                    let isDone = false;
                    let completionTime = null;
                    let photos: string[] = [];

                    if (shouldAttachImage) {
                        isDone = true;
                        // Time: 8AM + Random
                        const d = new Date(date);
                        d.setHours(8 + Math.floor(Math.random() * 10), Math.floor(Math.random() * 60));
                        completionTime = admin.firestore.Timestamp.fromDate(d);
                    }
                    // ELSE pending.

                    if (shouldAttachImage) {
                        try {
                            const d = completionTime ? completionTime.toDate() : new Date();
                            const url = await uploadMockProof(taskId, destId, customer.name, dateStr, d);
                            photos.push(url);
                            imageCount++;
                            console.log(`      📸 Generated proof for ${customer.name} on route ${routeId}`);
                        } catch (err) {
                            console.error('Error generating image:', err);
                        }
                    }

                    dests.push({
                        id: destId,
                        customerId: (customer as any).id,
                        isCompleted: isDone,
                        completedAt: completionTime,
                        photos: photos
                    });
                }
                return dests;
            };

            destinations = await buildDestinations();

            // Route Status: If all destinations completed -> COMPLETED, else if some -> IN_PROGRESS, else PENDING.
            const completedCount = destinations.filter((d: any) => d.isCompleted).length;
            let status = 'PENDING';
            if (completedCount === destinations.length) status = 'COMPLETED';
            else if (completedCount > 0) status = 'IN_PROGRESS';

            const empUser = usersToSeed.find(u => u.uid === empId);
            const empName = empUser ? empUser.name : 'Unknown';
            let formattedName = empName;
            // Short name formatting
            if (empName !== 'Unknown') {
                const parts = empName.trim().split(/\s+/);
                if (parts.length >= 2) {
                    formattedName = `${parts[0]} ${parts[parts.length - 1]}`;
                }
            }

            const taskRef = db.collection('routes').doc(taskId);

            routeBatch.set(taskRef, {
                id: taskId,
                title: `Route #${routeId} | ${dateStr} | ${selectedCustomers.length} Stops | ${formattedName}`,
                description: `Daily manifest.\nRoute:\n${selectedCustomers.map((c, i) => `${i + 1}. ${c.name}`).join('\n')}`,
                assignedTo: empId,
                dueDate: admin.firestore.Timestamp.fromDate(date),
                status: status,
                priority: priority,
                createdAt: admin.firestore.Timestamp.now(),
                destinations: destinations
            });
            taskCount++;
        }
    }

    await routeBatch.commit();
    console.log(`   ✨ Seeded ${taskCount} routes for ${EMPLOYEES.length} employees.`);
    console.log(`   ✨ Generated & Uploaded ${imageCount} mock proof images.`);

    if (todayDateStrForCounter) {
        await db.collection('config').doc('counters').set({
            lastDateStr: todayDateStrForCounter,
            dailyCount: todayFinalCount
        }, { merge: true });
        console.log(`   ✅ Atomic counter updated to ${todayDateStrForCounter}.${todayFinalCount}`);
    } else {
        console.log('   ℹ️ No tasks seeded for "Today" (Maybe Friday?), counter not updated.');
    }
    console.log('\n');

    // 4. SEED APP ISSUES
    console.log('🐛  Seeding App Issues...');
    console.log('---------------------------------------------');
    const issueBatch = db.batch();

    const potentialReporters = usersToSeed.filter(u => u.role !== 'ADMINISTRATOR');

    for (const [index, issue] of APP_ISSUES.entries()) {
        const issueId = `issue-seed-${index}`;
        const issueRef = db.collection('app_issues').doc(issueId);

        const reporter = potentialReporters[Math.floor(Math.random() * potentialReporters.length)];

        const reportedAt = new Date();
        reportedAt.setDate(reportedAt.getDate() - Math.floor(Math.random() * 30));

        issueBatch.set(issueRef, {
            id: issueId,
            ticketNumber: generateTicketNumber(),
            userId: reporter.uid,
            userName: reporter.name,
            reportedAt: admin.firestore.Timestamp.fromDate(reportedAt),
            issueDescription: issue.description,
            severity: issue.severity,
            status: issue.status,
            developerComment: issue.developerComment || null
        });
    }
    await issueBatch.commit();
    console.log(`   ✨ Seeded ${APP_ISSUES.length} app issues.`);

    console.log('\n=============================================');
    console.log('🎉  SEEDING COMPLETE');
    console.log('=============================================\n');
    process.exit(0);
}

seedFirestore();
