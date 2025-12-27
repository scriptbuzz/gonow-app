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
        phoneNumber: '+97433000000',
        role: 'ADMINISTRATOR'
    },
    // 2 Managers (Includes 'manager@' + Arabic Name)
    {
        uid: generateUID(),
        email: 'manager@thewarehouse.com',
        name: 'Manager',
        password: 'Felfel7elo',
        phoneNumber: '+97466000001',
        role: 'MANAGER'
    },
    {
        uid: generateUID(),
        email: 'abdulla@thewarehouse.com',
        name: 'Abdulla Al-Thani',
        password: 'Felfel7elo',
        phoneNumber: '+97455000002',
        role: 'MANAGER'
    },
    // 5 Employees (Includes 'fahad@' + Arabic/Expat Names)
    {
        uid: generateUID(),
        email: 'fahad@thewarehouse.com',
        name: 'Fahad Al-Kuwari',
        password: 'Felfel7elo',
        phoneNumber: '+97477000003',
        role: 'EMPLOYEE'
    },
    {
        uid: generateUID(),
        email: 'asma@thewarehouse.com',
        name: 'Asma Al-Amri',
        password: 'Felfel7elo',
        phoneNumber: '+97433000004',
        role: 'EMPLOYEE'
    },
    {
        uid: generateUID(),
        email: 'yousef@thewarehouse.com',
        name: 'Yousef Ahmed',
        password: 'Felfel7elo',
        phoneNumber: '+97466000005',
        role: 'EMPLOYEE'
    },
    {
        uid: generateUID(),
        email: 'ramesh@thewarehouse.com',
        name: 'Ramesh Kumar',
        password: 'Felfel7elo',
        phoneNumber: '+97455000006',
        role: 'EMPLOYEE'
    },
    {
        uid: generateUID(),
        email: 'noor@thewarehouse.com',
        name: 'Noor Al-Hassan',
        password: 'Felfel7elo',
        phoneNumber: '+97477000007',
        role: 'EMPLOYEE'
    },
    // Broadening the workforce (10 New Employees)
    { uid: generateUID(), email: 'ali.m@thewarehouse.com', name: 'Ali Mahdi', password: 'Felfel7elo', role: 'EMPLOYEE' },
    { uid: generateUID(), email: 'sara.k@thewarehouse.com', name: 'Sara Khalil', password: 'Felfel7elo', role: 'EMPLOYEE' },
    { uid: generateUID(), email: 'omar.j@thewarehouse.com', name: 'Omar Jamal', password: 'Felfel7elo', role: 'EMPLOYEE' },
    { uid: generateUID(), email: 'layla.r@thewarehouse.com', name: 'Layla Rashidi', password: 'Felfel7elo', role: 'EMPLOYEE' },
    { uid: generateUID(), email: 'hassan.b@thewarehouse.com', name: 'Hassan Bakr', password: 'Felfel7elo', role: 'EMPLOYEE' },
    { uid: generateUID(), email: 'zainab.a@thewarehouse.com', name: 'Zainab Abbas', password: 'Felfel7elo', role: 'EMPLOYEE' },
    { uid: generateUID(), email: 'khalid.s@thewarehouse.com', name: 'Khalid Salem', password: 'Felfel7elo', role: 'EMPLOYEE' },
    { uid: generateUID(), email: 'fatima.n@thewarehouse.com', name: 'Fatima Nasser', password: 'Felfel7elo', role: 'EMPLOYEE' },
    { uid: generateUID(), email: 'ibrahim.y@thewarehouse.com', name: 'Ibrahim Yassin', password: 'Felfel7elo', role: 'EMPLOYEE' },
    { uid: generateUID(), email: 'muna.f@thewarehouse.com', name: 'Muna Faris', password: 'Felfel7elo', role: 'EMPLOYEE' }
];

const BASE_PRODUCTS = [
    // Office
    { name: "Premium A4 Paper", sku: "OFF-001", category: "Office", price: 12.50, unit: "box", inStock: true, quantity: 150 },
    { name: "Ballpoint Pens (Blue)", sku: "OFF-002", category: "Office", price: 4.99, unit: "pack", inStock: true, quantity: 200 },
    { name: "Heavy Duty Stapler", sku: "OFF-003", category: "Office", price: 18.25, unit: "pcs", inStock: true, quantity: 45 },
    { name: "Sticky Notes (Neon)", sku: "OFF-004", category: "Office", price: 3.50, unit: "pack", inStock: true, quantity: 300 },
    { name: "File Folders (Manila)", sku: "OFF-005", category: "Office", price: 8.75, unit: "pack", inStock: false, quantity: 0 },

    // Electronics
    { name: "Wireless Mouse", sku: "ELE-001", category: "Electronics", price: 29.99, unit: "pcs", inStock: true, quantity: 85 },
    { name: "Mechanical Keyboard", sku: "ELE-002", category: "Electronics", price: 89.50, unit: "pcs", inStock: true, quantity: 20 },
    { name: "USB-C Hub (7-in-1)", sku: "ELE-003", category: "Electronics", price: 45.00, unit: "pcs", inStock: false, quantity: 0 },
    { name: "27\" IPS Monitor", sku: "ELE-004", category: "Electronics", price: 249.00, unit: "pcs", inStock: true, quantity: 12 },
    { name: "HDMI Cable (2m)", sku: "ELE-005", category: "Electronics", price: 15.00, unit: "pcs", inStock: true, quantity: 100 },

    // Grocery
    { name: "Organic Coffee Beans", sku: "GRO-001", category: "Grocery", price: 18.50, unit: "bag", inStock: true, quantity: 40 },
    { name: "Green Tea (Matcha)", sku: "GRO-002", category: "Grocery", price: 12.00, unit: "box", inStock: true, quantity: 60 },
    { name: "Almond Milk (Unsweetened)", sku: "GRO-003", category: "Grocery", price: 3.99, unit: "pack", inStock: true, quantity: 120 },
    { name: "Sugar Packets", sku: "GRO-004", category: "Grocery", price: 5.50, unit: "box", inStock: true, quantity: 200 },
    { name: "Sparkling Water (Lemon)", sku: "GRO-005", category: "Grocery", price: 1.25, unit: "bottle", inStock: false, quantity: 0 },

    // Packaging & Supplies
    { name: "Industrial Tape", sku: "PKG-001", category: "Packaging", price: 6.50, unit: "roll", inStock: true, quantity: 300 },
    { name: "Cardboard Boxes (Large)", sku: "PKG-002", category: "Packaging", price: 2.50, unit: "pcs", inStock: true, quantity: 500 },
    { name: "Bubble Wrap (50m)", sku: "PKG-003", category: "Packaging", price: 22.00, unit: "roll", inStock: true, quantity: 30 },
    { name: "Cleaning Kit (Pro)", sku: "SUP-001", category: "Supplies", price: 55.00, unit: "kit", inStock: true, quantity: 25 },
    { name: "Hand Sanitizer (5L)", sku: "SUP-002", category: "Supplies", price: 35.00, unit: "bottle", inStock: true, quantity: 50 },

    // Furniture
    { name: "Ergonomic Office Chair", sku: "FUR-001", category: "Furniture", price: 350.00, unit: "pcs", inStock: true, quantity: 8 },
    { name: "Standing Desk (Electric)", sku: "FUR-002", category: "Furniture", price: 599.00, unit: "pcs", inStock: false, quantity: 0 }
];

const CUSTOMERS = [
    {
        name: 'Al Meera',
        address: 'Al Mansoura Street',
        city: 'Doha',
        region: 'Al Mansoura',
        contactName: 'Mohammed Ali',
        phone1: '+97444112233',
        geoLocation: 'https://maps.google.com/?q=25.2700,51.5400',
        coordinates: { lat: 25.2700, lng: 51.5400 },
        color: 'green'
    },
    {
        name: 'Lulu Hypermarket',
        address: 'D Ring Road',
        city: 'Doha',
        region: 'Old Airport',
        contactName: 'Suresh Kumar',
        phone1: '+97444667788',
        geoLocation: 'https://maps.google.com/?q=25.2635,51.5280',
        coordinates: { lat: 25.2635, lng: 51.5280 },
        color: 'red'
    },
    {
        name: 'Family Food Centre',
        address: 'Al Mirqab Al Jadeed St',
        city: 'Doha',
        region: 'Al Nasr',
        contactName: 'Abdul Rahman',
        phone1: '+97444422456',
        geoLocation: 'https://maps.google.com/?q=25.2854,51.5034',
        coordinates: { lat: 25.2854, lng: 51.5034 },
        color: 'blue'
    },
    {
        name: 'Safari Mall',
        address: 'Abu Hamour',
        city: 'Doha',
        region: 'Abu Hamour',
        contactName: 'Manager Safari',
        phone1: '+97444191441',
        geoLocation: 'https://maps.google.com/?q=25.2100,51.4900',
        coordinates: { lat: 25.2100, lng: 51.4900 },
        color: 'orange'
    },
    {
        name: 'Saudia Hypermarket',
        address: 'Salwa Road',
        city: 'Doha',
        region: 'Al Aziziyah',
        contactName: 'Ali Hassan',
        phone1: '+97444556677',
        geoLocation: 'https://maps.google.com/?q=25.2800,51.4200',
        coordinates: { lat: 25.2800, lng: 51.4200 },
        color: 'purple'
    },
    {
        name: 'Souq Al Baladi',
        address: 'Wholesale Market St',
        city: 'Doha',
        region: 'Abu Hamour',
        contactName: 'Baladi Fresh',
        phone1: '+97444998877',
        geoLocation: 'https://maps.google.com/?q=25.2200,51.5000',
        coordinates: { lat: 25.2200, lng: 51.5000 },
        color: 'emerald'
    },
    {
        name: 'Al Meera Legtaifiya',
        address: 'Legtaifiya',
        city: 'Doha',
        region: 'West Bay',
        contactName: 'Store Manager',
        phone1: '+97440112233',
        geoLocation: 'https://maps.google.com/?q=25.3500,51.5200',
        coordinates: { lat: 25.3500, lng: 51.5200 },
        color: 'teal'
    },
    {
        name: 'Mega Mart',
        address: 'The Centre',
        city: 'Doha',
        region: 'Salwa Road',
        contactName: 'Mega Manager',
        phone1: '+97444440000',
        geoLocation: 'https://maps.google.com/?q=25.2600,51.5000',
        coordinates: { lat: 25.2600, lng: 51.5000 },
        color: 'indigo'
    },
    {
        name: 'Spinneys',
        address: 'The Pearl',
        city: 'Doha',
        region: 'Porto Arabia',
        contactName: 'Spinneys Manager',
        phone1: '+97444111222',
        geoLocation: 'https://maps.google.com/?q=25.3600,51.5500',
        coordinates: { lat: 25.3600, lng: 51.5500 },
        color: 'rose'
    },
    {
        name: 'Lulu Express',
        address: 'Education City',
        city: 'Al Rayyan',
        region: 'Qatar Foundation',
        contactName: 'QF Branch Manager',
        phone1: '+97444559988',
        geoLocation: 'https://maps.google.com/?q=25.3200,51.4400',
        coordinates: { lat: 25.3200, lng: 51.4400 },
        color: 'amber'
    },
    {
        name: 'Rawabi Hypermarket',
        address: 'Al Rayyan',
        city: 'Al Rayyan',
        region: 'Al Rayyan',
        contactName: 'Rawabi Manager',
        phone1: '+97444880000',
        geoLocation: 'https://maps.google.com/?q=25.2900,51.4300',
        coordinates: { lat: 25.2900, lng: 51.4300 },
        color: 'yellow'
    },
    {
        name: 'Grand Hypermarket',
        address: 'Ezdan Mall',
        city: 'Al Wukair',
        region: 'Al Wukair',
        contactName: 'Grand Manager',
        phone1: '+97444778899',
        geoLocation: 'https://maps.google.com/?q=25.1700,51.5800',
        coordinates: { lat: 25.1700, lng: 51.5800 },
        color: 'blue'
    },
    // Expanded Customer Base (15 New Customers)
    { name: 'Monoprix Pearl', address: 'The Pearl', city: 'Doha', region: 'The Pearl', contactName: 'Jean Pierre', phone1: '+97444111222', color: 'red' },
    { name: 'Carrefour City Center', address: 'West Bay', city: 'Doha', region: 'West Bay', contactName: 'Manager CCC', phone1: '+97444111333', color: 'blue' },
    { name: 'Carrefour Villaggio', address: 'Al Waab', city: 'Doha', region: 'Al Waab', contactName: 'Manager Villaggio', phone1: '+97444111444', color: 'blue' },
    { name: 'Spar Supermarket', address: 'Tawar Mall', city: 'Doha', region: 'Al Markhiya', contactName: 'Spar Manager', phone1: '+97444111555', color: 'green' },
    { name: 'Quality Hypermarket', address: 'Salwa Road', city: 'Doha', region: 'Ain Khaled', contactName: 'Quality Manager', phone1: '+97444111666', color: 'orange' },
    { name: 'Masskar Hypermarket', address: 'Muaither', city: 'Al Rayyan', region: 'Muaither', contactName: 'Masskar Manager', phone1: '+97444111777', color: 'purple' },
    { name: 'Ansar Gallery', address: 'Barwa Commercial', city: 'Doha', region: 'Abu Hamour', contactName: 'Ansar Manager', phone1: '+97444111888', color: 'yellow' },
    { name: 'Paris Hypermarket', address: 'Industrial Area', city: 'Doha', region: 'Industrial Area', contactName: 'Paris Manager', phone1: '+97444111999', color: 'teal' },
    { name: 'Sidra Medical Supply', address: 'Education City', city: 'Doha', region: 'Al Rayyan', contactName: 'Sidra Supply', phone1: '+97444112000', color: 'cyan' },
    { name: 'Qatar Foundation HO', address: 'Education City', city: 'Doha', region: 'Al Rayyan', contactName: 'Facilities', phone1: '+97444112111', color: 'indigo' },
    { name: 'Doha Exhibition Center', address: 'West Bay', city: 'Doha', region: 'West Bay', contactName: 'Events Log', phone1: '+97444112222', color: 'violet' },
    { name: 'Hamad Hospital', address: 'Al Sadd', city: 'Doha', region: 'Al Sadd', contactName: 'Procurement', phone1: '+97444112333', color: 'rose' },
    { name: 'Mall of Qatar', address: 'Al Riffa', city: 'Al Rayyan', region: 'Al Riffa', contactName: 'Mall Mgmt', phone1: '+97444112444', color: 'fuchsia' },
    { name: 'Vendome Place', address: 'Lusail', city: 'Lusail', region: 'Lusail', contactName: 'Vendome Ops', phone1: '+97444112555', color: 'emerald' },
    { name: 'Ezdan Oasis', address: 'Al Wukair', city: 'Al Wukair', region: 'Al Wukair', contactName: 'Compound Mgr', phone1: '+97444112666', color: 'lime' }
];

// PROGRAMMATICALLY ADD 80 MORE CUSTOMERS TO REACH ~110
const MORE_CUSTOMER_TYPES = ['Supermarket', 'Grocery', 'Restaurant', 'Cafe', 'Boutique', 'Pharmacy', 'Bakery', 'Electronics'];
const MORE_REGIONS = ['West Bay', 'The Pearl', 'Lusail', 'Al Sadd', 'Bin Mahmoud', 'Madinat Khalifa', 'Al Rayyan', 'Umm Salal'];
const COLORS = ['slate', 'red', 'orange', 'amber', 'yellow', 'lime', 'green', 'emerald', 'teal', 'cyan', 'sky', 'blue', 'indigo', 'violet', 'purple', 'fuchsia', 'pink', 'rose'];

for (let i = 1; i <= 83; i++) {
    const type = MORE_CUSTOMER_TYPES[Math.floor(Math.random() * MORE_CUSTOMER_TYPES.length)];
    const region = MORE_REGIONS[Math.floor(Math.random() * MORE_REGIONS.length)];
    const color = COLORS[Math.floor(Math.random() * COLORS.length)];

    // Random roughly around Doha
    const lat = 25.15 + (Math.random() * 0.2);
    const lng = 51.40 + (Math.random() * 0.2);

    CUSTOMERS.push({
        name: `${type} ${Math.floor(Math.random() * 900) + 100} - ${region}`,
        address: `Street ${Math.floor(Math.random() * 100)}, Bldg ${Math.floor(Math.random() * 50)}`,
        city: 'Doha',
        region: region,
        contactName: `Manager ${i}`,
        phone1: `+974${Math.floor(Math.random() * 89999999) + 10000000}`,
        geoLocation: `https://maps.google.com/?q=${lat.toFixed(4)},${lng.toFixed(4)}`,
        coordinates: { lat, lng },
        color: color
    } as any);
}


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

    const collectionsToClear = ['users', 'customers', 'categories', 'routes', 'app_issues', 'products'];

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
                phoneNumber: user.phoneNumber || '',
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
            name: 'Doha Industrial Area Warehouse',
            coordinates: { lat: 25.1670, lng: 51.4390 },
            geoLocation: 'https://maps.google.com/?q=25.1670,51.4390'
        }
    }, { merge: true });
    console.log('   ✨ Delivery Configuration seeded.\n');

    // 2.7 SEED PRODUCTS
    console.log('📦  Seeding Products (Expanded to 55 items)...');
    console.log('---------------------------------------------');
    const prodBatch = db.batch();
    const seededProducts: any[] = [];

    // Generate 55 products for Pagination Testing (Base 16 + Variations)
    const generatedProducts = [];

    // Add Base Products
    BASE_PRODUCTS.forEach(p => generatedProducts.push(p));

    // Generate random variations
    const ADJECTIVES = ['Super', 'Economy', 'Bulk', 'Mini', 'XL', 'Premium', 'Basic', 'Ultra', 'Recycled', 'Smart'];
    for (let i = 0; i < 40; i++) {
        // Pick a base product
        const base = BASE_PRODUCTS[Math.floor(Math.random() * BASE_PRODUCTS.length)];
        const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
        generatedProducts.push({
            ...base,
            name: `${adj} ${base.name}`,
            price: Number((base.price * (0.8 + Math.random() * 0.5)).toFixed(2)),
            sku: `${base.sku}-${Math.floor(Math.random() * 1000)}`,
            quantity: Math.floor(Math.random() * 500)
        });
    }

    // Process all products
    for (const prod of generatedProducts) {
        const ref = db.collection('products').doc();
        const pData = {
            ...prod,
            id: ref.id,
            searchKey: prod.name.toLowerCase(), // CRITICAL FOR SEARCH
            createdAt: admin.firestore.FieldValue.serverTimestamp()
        };
        seededProducts.push(pData);
        prodBatch.set(ref, pData);
    }
    await prodBatch.commit();
    console.log(`   ✨ Seeded ${generatedProducts.length} products with SearchKeys.\n`);

    // 3. SEED ROUTES (Last 4 Days)
    console.log('📋  Seeding Routes (One per Employee/Day, 60 Days Window)...');
    console.log('---------------------------------------------');

    let routeBatch = db.batch();
    const startDate = new Date();
    startDate.setHours(0, 0, 0, 0);

    let taskCount = 0;
    let imageCount = 0;

    let todayDateStrForCounter = '';
    let todayFinalCount = 0;

    // RANGE: -60 days to 0 days (Approx 2 months of data for pagination)
    for (let day = -60; day <= 0; day++) {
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

        // Pagination & Performance: Generate MORE routes for 'Today' (Day 0)
        // Multiplier: 1 for history, 3 for today.
        const routesPerEmployee = (day === 0) ? 3 : 1;

        for (const empId of EMPLOYEES) {
            for (let rIndex = 0; rIndex < routesPerEmployee; rIndex++) {

                // ALWAYS CREATE A ROUTE FOR EACH EMPLOYEE ON WORKDAYS
                dailyCount++;
                const routeId = `${idDatePart}.${dailyCount}`;

                if (day === 0 && rIndex === routesPerEmployee - 1) {
                    // Update counter at end of batch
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

                const taskId = `route-${empId}-${day}-${rIndex}-${Math.random().toString(36).substr(2, 5)}`;

                const buildDestinations = async () => {
                    const dests = [];
                    for (const customer of selectedCustomers) {
                        const destId = Math.random().toString(36).substr(2, 9);

                        // Logic: 5% chance to attach image (Minimal)
                        const shouldAttachImage = Math.random() < 0.05;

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

                        let items = [];
                        // Add 1-3 random products to the delivery
                        const numItems = Math.floor(Math.random() * 3) + 1;
                        const shuffledProducts = [...seededProducts].sort(() => 0.5 - Math.random());

                        for (let k = 0; k < numItems; k++) {
                            const prod = shuffledProducts[k];
                            if (prod) {
                                items.push({
                                    productId: prod.id,
                                    name: prod.name,
                                    quantity: Math.floor(Math.random() * 5) + 1,
                                    unit: prod.unit,
                                    isVerified: isDone // If the route is done, assume items were verified
                                });
                            }
                        }

                        dests.push({
                            id: destId,
                            customerId: (customer as any).id,
                            isCompleted: isDone,
                            completedAt: completionTime,
                            photos: photos,
                            items: items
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

                try {
                    // Sanitize destinations: Firestore doesn't like undefined
                    const sanitizedDestinations = destinations.map(d => ({
                        ...d,
                        completedAt: d.completedAt || null, // Ensure null if falsy/undefined
                        items: d.items.map(i => ({
                            ...i,
                            productId: i.productId || 'UNKNOWN',
                            name: i.name || 'Unknown Product',
                            unit: i.unit || 'pcs'
                        }))
                    }));

                    routeBatch.set(taskRef, {
                        id: taskId,
                        title: `Route #${routeId} | ${dateStr} | ${selectedCustomers.length} Stops | ${formattedName}`,
                        description: `Daily manifest.\nRoute:\n${selectedCustomers.map((c, i) => `${i + 1}. ${c.name}`).join('\n')}`,
                        assignedTo: empId,
                        dueDate: admin.firestore.Timestamp.fromDate(date),
                        status: status || 'PENDING',
                        priority: priority || 'Medium',
                        createdAt: admin.firestore.Timestamp.now(),
                        createdBy: usersToSeed.find(u => u.role === 'MANAGER')?.uid || 'system',
                        destinations: sanitizedDestinations
                    });
                } catch (err) {
                    console.error(`Skipping invalid route ${taskId}:`, err);
                }

                taskCount++;
                if (taskCount % 400 === 0) {
                    await routeBatch.commit();
                    routeBatch = db.batch(); // Re-initialize
                }
            }
        }
    }

    // Commit remaining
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
