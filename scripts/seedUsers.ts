import admin from 'firebase-admin';
import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';

// 1. Initialize Firebase Admin
const serviceAccountPath = path.resolve(process.cwd(), 'service-account.json');

if (!fs.existsSync(serviceAccountPath)) {
    console.error('Service account file not found at:', serviceAccountPath);
    console.error('Please ensure you have a valid service-account.json in the root directory.');
    process.exit(1);
}

const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));

if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
    });
}

const db = admin.firestore();
const auth = admin.auth();

const REALISTIC_NAMES = [
    'Khalid Al-Thani', 'Mohammed Al-Kaabi', 'Ahmed Al-Kuwari', 'Jassim Al-Sulaiti',
    'Abdullah Al-Marri', 'Fahad Al-Hajri', 'Nasser Al-Attiyah', 'Omar Al-Jaber',
    'Saeed Al-Naimi', 'Hassan Al-Sada', 'Yousef Al-Emadi', 'Ali Al-Ansari',
    'Ibrahim Al-Binali', 'Hamad Al-Mannai', 'Saleh Al-Yafei', 'Rashid Al-Dosari',
    'Ghanim Al-Muftah', 'Abdulrahman Al-Thani', 'Saud Al-Mohannadi', 'Mubarak Al-Khater',
    'Tariq Al-Ali', 'Salem Al-Hajri', 'Faisal Al-Kuwari', 'Majid Al-Naimi', 'Sultan Al-Abdullah'
];

// Tenant Configuration
const TENANTS = {
    ROOT: {
        id: '00000000-0000-0000-0000-000000000000', // Nil UUID for System Root
        name: 'GoNow Root',
        slug: 'system'
    },
    A: {
        id: uuidv4(), // Random UUID for Tenant A
        name: 'Fast Logistics',
        slug: 'fast-log'
    },
    B: {
        id: uuidv4(), // Random UUID for Tenant B
        name: 'Slow Movers',
        slug: 'slow-move'
    }
};

// ... (imports)

// 1. Initialize Firebase Admin
// ... (service account setup)

// Tenant Configuration
// ...

// Load Env from .env.production if not set
if (!process.env.SEED_USER_PASSWORD && fs.existsSync(path.resolve(process.cwd(), '.env.production'))) {
    const envConfig = fs.readFileSync(path.resolve(process.cwd(), '.env.production'), 'utf8');
    envConfig.split('\n').forEach(line => {
        const [key, value] = line.split('=');
        if (key && value && key.trim() === 'SEED_USER_PASSWORD') {
            process.env.SEED_USER_PASSWORD = value.trim();
        }
    });
}

const BASE_PASSWORD = process.env.SEED_USER_PASSWORD;

if (!BASE_PASSWORD) {
    console.error('❌ SEED_USER_PASSWORD environment variable is not set.');
    console.error('Please add it to your .env file or export it before running the seed script.');
    process.exit(1);
}

async function wipeData() {
    console.log('\n🧹 WIPING OLD DATA...');

    // 1. Wipe Users Collection
    const usersSnapshot = await db.collection('users').get();
    const batch = db.batch();
    usersSnapshot.docs.forEach((doc) => {
        batch.delete(doc.ref);
    });

    // 2. Wipe Tenants Collection (formerly Organizations)
    const tenantsSnapshot = await db.collection('tenants').get();
    tenantsSnapshot.docs.forEach((doc) => {
        batch.delete(doc.ref);
    });

    await batch.commit();
    console.log(`   - Deleted ${usersSnapshot.size} user docs and ${tenantsSnapshot.size} tenant docs from Firestore.`);

    // 3. Wipe Auth Users (We'll do this by listing all and filtering, or just deleting those we know about?
    // Safer to delete those we are about to recreate to ensure clean slate, or list all.
    // Let's list all users and delete them to be absolutely sure.)
    let nextPageToken;
    let deletedCount = 0;
    do {
        const listUsersResult = await auth.listUsers(1000, nextPageToken);
        const uidsToDelete = listUsersResult.users.map((userRecord) => userRecord.uid);
        if (uidsToDelete.length > 0) {
            await auth.deleteUsers(uidsToDelete);
            deletedCount += uidsToDelete.length;
        }
        nextPageToken = listUsersResult.pageToken;
    } while (nextPageToken);

    console.log(`   - Deleted ${deletedCount} users from Firebase Auth.`);
    // ... (previous content)

    console.log(`   - Deleted ${deletedCount} users from Firebase Auth.`);
}

// --- NEW HELPERS FOR DATA SEEDING ---

async function ensureProducts(tenantId: string, orgName: string) {
    console.log(`   > Seeding products for ${orgName}...`);
    const batch = db.batch();

    const BASE_PRODUCTS = [
        { name: "Premium A4 Paper", sku: "OFF-001", price: 12.50, category: 'General' },
        { name: "Ballpoint Pens", sku: "OFF-002", price: 5.00, category: 'General' },
        { name: "Desk Chair", sku: "FUR-001", price: 150.00, category: 'Furniture' },
        { name: "Coffee Beans", sku: "GRO-001", price: 20.00, category: 'Groceries' },
        { name: "Laptop Stand", sku: "TEC-001", price: 45.00, category: 'Tech' },
        { name: "USB-C Cable", sku: "TEC-002", price: 15.00, category: 'Tech' }
    ];

    for (const prod of BASE_PRODUCTS) {
        const ref = db.collection('products').doc();
        batch.set(ref, {
            id: ref.id,
            tenantId: tenantId, // <--- EXPLICIT LINK
            name: prod.name,
            sku: prod.sku,
            price: prod.price,
            category: prod.category,
            quantity: Math.floor(Math.random() * 500),
            inStock: true,
            searchKey: prod.name.toLowerCase(),
            createdAt: admin.firestore.FieldValue.serverTimestamp()
        });
    }
    await batch.commit();
    console.log(`     + Created ${BASE_PRODUCTS.length} products.`);
}

async function ensureCustomers(tenantId: string, orgName: string) {
    console.log(`   > Seeding customers for ${orgName}...`);
    const batch = db.batch();

    const GENERIC_CUSTOMERS = [
        { name: "Corner Store", address: "123 Main St" },
        { name: "City Market", address: "456 Downtown Ave" },
        { name: "Tech Hub", address: "789 Innovation Dr" }
    ];

    for (const cust of GENERIC_CUSTOMERS) {
        const ref = db.collection('customers').doc();
        batch.set(ref, {
            id: ref.id,
            tenantId: tenantId, // <--- EXPLICIT LINK
            name: cust.name,
            contactName: "John Doe",
            email: "contact@example.com",
            address: cust.address,
            searchKey: cust.name.toLowerCase(),
            createdAt: admin.firestore.FieldValue.serverTimestamp()
        });
    }
    await batch.commit();
    console.log(`     + Created ${GENERIC_CUSTOMERS.length} customers.`);
}

// --- END HELPERS ---

async function ensureOrg(orgConfig: any) {
    // ... (keep existing)
    const orgRef = db.collection('tenants').doc(orgConfig.id);
    await orgRef.set({
        id: orgConfig.id,
        slug: orgConfig.slug,
        name: orgConfig.name,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        subscription: { planId: 'PRO', status: 'ACTIVE' },
        settings: { currency: 'USD', language: 'en' }
    });
    console.log(`   + Created Org: ${orgConfig.name} (${orgConfig.id})`);
}

async function ensureUser(userConfig: { email: string; role: string; name: string; tenantId: string }) {
    // ... (keep existing logic)
    const { email, role, name, tenantId } = userConfig;
    try {
        const userRecord = await auth.createUser({
            email,
            password: BASE_PASSWORD,
            displayName: name,
            emailVerified: true
        });
        await db.collection('users').doc(userRecord.uid).set({
            id: userRecord.uid,
            uid: userRecord.uid,
            tenantId: tenantId,
            name: name,
            searchKey: name.toLowerCase(),
            email: email,
            role: role,
            phoneNumber: `+974${Math.floor(Math.random() * 89999999) + 10000000}`,
            createdAt: admin.firestore.FieldValue.serverTimestamp()
        });
        console.log(`   + Created User: ${email} [${role}] @ ${tenantId}`);
        return userRecord.uid;
    } catch (error: any) {
        console.error(`   ! Failed to create ${email}: ${error.message}`);
        return null;
    }
}

async function seedUsers() {
    console.log('\n=============================================');
    console.log('🌱  STARTING MULTI-TENANT SEEDING (FULL DATA)');
    console.log('=============================================\n');

    try {
        await wipeData();

        // Extra Wipes for Full Clean Slate
        const extraCollections = ['products', 'customers', 'routes', 'vehicles', 'app_issues'];
        for (const colName of extraCollections) {
            const snap = await db.collection(colName).get();
            const batch = db.batch();
            snap.docs.forEach(doc => batch.delete(doc.ref));
            await batch.commit();
            console.log(`   - Wiped ${snap.size} docs from ${colName}.`);
        }
        // ...
        // --- NEW HELPERS FOR DATA SEEDING ---

        async function ensureAppIssues(tenantId: string, orgName: string) {
            console.log(`   > Seeding app_issues for ${orgName}...`);
            const batch = db.batch();

            const ISSUES = [
                { description: "App crashes when trying to upload a photo.", severity: "HIGH", status: "PENDING" },
                { description: "Map pin off for Rex Bakery.", severity: "LOW", status: "CLOSED" }
            ];

            for (const issue of ISSUES) {
                const ref = db.collection('app_issues').doc();
                batch.set(ref, {
                    id: ref.id,
                    tenantId: tenantId,
                    description: issue.description,
                    severity: issue.severity,
                    status: issue.status,
                    reportedAt: admin.firestore.Timestamp.now(),
                    userId: 'system' // or leave generic
                });
            }
            await batch.commit();
            console.log(`     + Created ${ISSUES.length} issues.`);
        }

        async function ensureVehicles(tenantId: string, orgName: string) {
            console.log(`   > Seeding vehicles for ${orgName}...`);
            const batch = db.batch();

            const FLEET = [
                { name: "Van #1", licensePlate: "V1-100", type: "VAN", make: "Ford", model: "Transit", year: 2022 },
                { name: "Truck #1", licensePlate: "T1-200", type: "TRUCK", make: "Volvo", model: "FH16", year: 2021 },
                { name: "Bike #1", licensePlate: "B1-050", type: "BIKE", make: "Honda", model: "PCX", year: 2023 }
            ];

            for (const v of FLEET) {
                const ref = db.collection('vehicles').doc();
                batch.set(ref, {
                    id: ref.id,
                    tenantId: tenantId,
                    name: v.name,
                    searchKey: v.name.toLowerCase(),
                    licensePlate: v.licensePlate,
                    type: v.type,
                    status: 'ACTIVE',
                    make: v.make,
                    model: v.model,
                    year: v.year,
                    vin: uuidv4().replace(/-/g, '').substring(0, 17).toUpperCase(), // Fake VIN
                    mileage: Math.floor(Math.random() * 50000) + 1000,
                    createdAt: admin.firestore.Timestamp.now()
                });
            }
            await batch.commit();
            console.log(`     + Created ${FLEET.length} vehicles.`);
        }
        // ...
        // 3. Create Tenant Data (Products/Customers)
        console.log('\n📦  CREATING TENANT DATA...');
        await ensureProducts(TENANTS.A.id, TENANTS.A.name);
        await ensureCustomers(TENANTS.A.id, TENANTS.A.name);
        await ensureAppIssues(TENANTS.A.id, TENANTS.A.name);
        await ensureVehicles(TENANTS.A.id, TENANTS.A.name);

        await ensureProducts(TENANTS.B.id, TENANTS.B.name);
        await ensureCustomers(TENANTS.B.id, TENANTS.B.name);
        await ensureAppIssues(TENANTS.B.id, TENANTS.B.name);
        await ensureVehicles(TENANTS.B.id, TENANTS.B.name);

        // 1. Create Organizations
        console.log('\n🏗️  CREATING ORGANIZATIONS...');
        await ensureOrg(TENANTS.ROOT);
        await ensureOrg(TENANTS.A);
        await ensureOrg(TENANTS.B);

        // 2. Create Users
        console.log('\n👥  CREATING USERS...');

        // ... (keep user creation calls Root, Tenant A, Tenant B)
        await ensureUser({ email: 'root@gonow.sys', role: 'SUPER_ADMIN', name: 'System Root', tenantId: TENANTS.ROOT.id });

        // Tenant A
        await ensureUser({ email: 'admin@fast.log', role: 'ADMINISTRATOR', name: 'Fast Admin', tenantId: TENANTS.A.id });
        await ensureUser({ email: 'manager@fast.log', role: 'MANAGER', name: 'Fast Manager', tenantId: TENANTS.A.id });

        // Tenant B
        await ensureUser({ email: 'admin@slow.move', role: 'ADMINISTRATOR', name: 'Slow Admin', tenantId: TENANTS.B.id });
        await ensureUser({ email: 'manager@slow.move', role: 'MANAGER', name: 'Slow Manager', tenantId: TENANTS.B.id });

        // Test Users
        console.log('\n🧪  CREATING TEST USERS...');
        // Tenant A Test User
        await ensureUser({
            email: 'test@fast-log.com',
            role: 'ADMINISTRATOR',
            name: 'Test User',
            tenantId: TENANTS.A.id
        });
        // Tenant B Test User
        await ensureUser({
            email: 'test@slow-move.com',
            role: 'ADMINISTRATOR',
            name: 'Test User',
            tenantId: TENANTS.B.id
        });

        // 3. Create Tenant Data (Products/Customers)
        console.log('\n📦  CREATING TENANT DATA...');
        await ensureProducts(TENANTS.A.id, TENANTS.A.name);
        await ensureCustomers(TENANTS.A.id, TENANTS.A.name);

        await ensureProducts(TENANTS.B.id, TENANTS.B.name);
        await ensureCustomers(TENANTS.B.id, TENANTS.B.name);
        // await ensureVehicles(TENANTS.B.id, TENANTS.B.name); // Already called above

    } catch (error) {
        console.error('\n❌ Seeding failed:', error);
        process.exit(1);
    }

    console.log('\n=============================================');
    console.log('🎉  FULL SEEDING COMPLETE');
    console.log('=============================================\n');
    process.exit(0);
}

seedUsers();
