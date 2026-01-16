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
    // Qatari / Arabic Names
    'Khalid Al-Thani', 'Mohammed Al-Kaabi', 'Ahmed Al-Kuwari', 'Jassim Al-Sulaiti', 'Abdullah Al-Marri',
    'Fahad Al-Hajri', 'Nasser Al-Attiyah', 'Omar Al-Jaber', 'Saeed Al-Naimi', 'Hassan Al-Sada',
    'Yousef Al-Emadi', 'Ali Al-Ansari', 'Ibrahim Al-Binali', 'Hamad Al-Mannai', 'Saleh Al-Yafei',
    'Mansour Al-Mahmoud', 'Rashid Al-Khalifi', 'Faisal Al-Hanzab', 'Sultan Al-Dosari', 'Mubarak Al-Khulaifi',
    'Ghanim Al-Muftah', 'Saoud Al-Mohannadi', 'Khalifa Al-Misnad', 'Talal Al-Darwish', 'Abdulaziz Al-Subaie',

    // Indian Names
    'Rajesh Pillai', 'Suresh Kumar', 'Amit Sharma', 'Vijay Singh', 'Deepak Nair',
    'Rahul Verma', 'Anand Kulkarni', 'Sanjay Reddy', 'Karthik Raja', 'Balaji Vishwanathan',
    'Ramesh Iyer', 'Vikram Sethi', 'Arjun Kapur', 'Nitin Bose', 'Pankaj Mishra',
    'Sunil Shetty', 'Ravi Teja', 'Manish Pandey', 'Aditya Gokhale', 'Sandeep Warrier',
    'Praveen Kumar', 'Ashok Gehlot', 'Kishore Kumar', 'Mohan Lal', 'Prabhu Deva'
];

type City = 'Dubai, UAE' | 'Amman, Jordan' | 'Doha, Qatar' | 'Riyadh, KSA';

const CITY_CONFIGS: Record<City, any> = {
    'Amman, Jordan': {
        latRange: { min: 31.90, max: 32.05 },
        lngRange: { min: 35.85, max: 36.00 },
        phonePrefix: '+9627',
        cityName: 'Amman',
        countryName: 'Jordan',
        warehouse: { name: 'Amman Distribution Hub', lat: 31.9442, lng: 35.8856 },
        baseCustomers: [
            { name: 'Cozmo', address: 'Abdoun Circle', region: 'Abdoun', lat: 31.9480, lng: 35.8890 },
            { name: 'Safeway', address: 'Seventh Circle', region: 'Seventh Circle', lat: 31.9515, lng: 35.8562 },
            { name: 'Taj Mall', address: 'Abdoun St', region: 'Abdoun', lat: 31.9400, lng: 35.8900 },
            { name: 'Habibah Sweets', address: 'Downtown', region: 'Downtown', lat: 31.9500, lng: 35.9330 }
        ]
    },
    'Dubai, UAE': {
        latRange: { min: 25.05, max: 25.30 },
        lngRange: { min: 55.15, max: 55.45 },
        phonePrefix: '+9715',
        cityName: 'Dubai',
        countryName: 'UAE',
        warehouse: { name: 'Jebel Ali Logistics Center', lat: 24.9857, lng: 55.0844 },
        baseCustomers: [
            { name: 'Spinneys', address: 'Sheikh Zayed Rd', region: 'Al Barsha', lat: 25.1150, lng: 55.1950 },
            { name: 'Waitrose', address: 'Dubai Mall', region: 'Downtown Dubai', lat: 25.1970, lng: 55.2790 }
        ]
    },
    'Doha, Qatar': {
        latRange: { min: 25.20, max: 25.40 },
        lngRange: { min: 51.45, max: 51.65 },
        phonePrefix: '+974',
        cityName: 'Doha',
        countryName: 'Qatar',
        warehouse: { name: 'Doha Industrial Phase 1', lat: 25.1956, lng: 51.4423 },
        baseCustomers: [
            { name: 'Al Meera', address: 'Al Mansoura St', region: 'Al Mansoura', lat: 25.2700, lng: 51.5400 },
            { name: 'LuLu Hypermarket', address: 'D-Ring Rd', region: 'Old Airport', lat: 25.2450, lng: 51.5550 }
        ]
    },
    'Riyadh, KSA': {
        latRange: { min: 24.60, max: 24.85 },
        lngRange: { min: 46.55, max: 46.85 },
        phonePrefix: '+9665',
        cityName: 'Riyadh',
        countryName: 'KSA',
        warehouse: { name: 'Riyadh Central Distribution', lat: 24.7136, lng: 46.6753 },
        baseCustomers: [
            { name: 'Panda', address: 'Takhassusi St', region: 'Al Maather', lat: 24.6850, lng: 46.6650 },
            { name: 'Tamimi Markets', address: 'King Abdullah Rd', region: 'Al Wurud', lat: 24.7350, lng: 46.6850 }
        ]
    }
};

const GENERIC_BUSINESS_NAMES = [
    'Golden Star', 'Desert Rose', 'Blue Ocean', 'Skyline', 'Pearl Harbor', 'Zayani', 'Modern Vision', 'Elite', 'Prime', 'Superior',
    'Global', 'Universal', 'Fast Track', 'Reliable', 'Quick Stop', 'Falcon', 'Arabian', 'Oasis', 'Sands', 'Dunes'
];

const BUSINESS_TYPES = ['Trading', 'Trading & Contracting', 'Services', 'Commercial', 'General Store', 'Market', 'Hypermarket', 'Wholesale', 'Retail', 'Group'];

const CONTACT_NAMES = [
    'Mohammed', 'Ahmed', 'Ali', 'Hassan', 'Ibrahim', 'Yousef', 'Saeed', 'Omar', 'Khalid', 'Jassim',
    'Rajesh', 'Suresh', 'Amit', 'Vijay', 'Deepak', 'Rahul', 'Anand', 'Sanjay', 'Karthik', 'Balaji'
];

const PRODUCT_ADJECTIVES = [
    'Premium', 'Ultra', 'Super', 'Pro', 'Classic', 'Elite', 'Luxury', 'Essential', 'Advanced', 'Pure',
    'Organic', 'Natural', 'Heavy Duty', 'Eco-Friendly', 'High Performance'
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

async function ensureProducts(tenantId: string, orgName: string, industry: 'general' | 'auto' = 'general') {
    console.log(`   > Seeding products for ${orgName} (${industry})...`);
    const batch = db.batch();

    let baseProds: any[] = [];
    if (industry === 'auto') {
        baseProds = [
            { name: "Synthetic Engine Oil 5W-30", sku: "OIL-001", price: 35.00, unit: "liter", category: 'Lubricants' },
            { name: "Brake Pad Set - Front", sku: "BRK-001", price: 120.00, unit: "set", category: 'Braking' },
            { name: "12V Car Battery", sku: "BAT-001", price: 250.00, unit: "pcs", category: 'Electrical' },
            { name: "Air Filter", sku: "FLT-001", price: 45.00, unit: "pcs", category: 'Filters' }
        ];
    } else {
        baseProds = [
            { name: "Premium A4 Paper", sku: "OFF-001", price: 12.50, unit: "box", category: 'General' },
            { name: "Ballpoint Pens", sku: "OFF-002", price: 5.00, unit: "pack", category: 'General' },
            { name: "Desk Chair", sku: "FUR-001", price: 150.00, unit: "pcs", category: 'Furniture' },
            { name: "Coffee Beans", sku: "GRO-001", price: 20.00, unit: "bag", category: 'Groceries' }
        ];
    }

    const seededProducts = [];
    const NUM_PRODUCTS = 20;

    for (let i = 0; i < NUM_PRODUCTS; i++) {
        const base = baseProds[i % baseProds.length];
        const ref = db.collection('products').doc();
        const inStock = Math.random() > 0.15;
        const name = i >= baseProds.length
            ? `${PRODUCT_ADJECTIVES[Math.floor(Math.random() * PRODUCT_ADJECTIVES.length)]} ${base.name}`
            : base.name;

        const data = {
            id: ref.id,
            tenantId: tenantId,
            name: name,
            sku: `${base.sku}-${i}`,
            price: base.price,
            category: base.category,
            quantity: inStock ? Math.floor(Math.random() * 500) : 0,
            inStock: inStock,
            searchKey: name.toLowerCase(),
            createdAt: admin.firestore.FieldValue.serverTimestamp()
        };
        batch.set(ref, data);
        seededProducts.push(data);
    }
    await batch.commit();
    console.log(`     + Created ${seededProducts.length} rich products.`);
    return seededProducts;
}

async function ensureCustomers(tenantId: string, orgName: string, cityKey: City = 'Amman, Jordan') {
    console.log(`   > Seeding customers for ${orgName} (${cityKey})...`);
    const batch = db.batch();
    const config = CITY_CONFIGS[cityKey];

    // Save Warehouse Config first
    await db.collection('config').doc(tenantId).set({
        warehouseLocation: {
            name: config.warehouse.name,
            coordinates: { lat: config.warehouse.lat, lng: config.warehouse.lng },
            geoLocation: `https://maps.google.com/?q=${config.warehouse.lat},${config.warehouse.lng}`
        }
    }, { merge: true });

    const customers: any[] = [];
    const usedNames = new Set();

    // 1. Base Customers
    for (const c of config.baseCustomers) {
        const ref = db.collection('customers').doc();
        const data = {
            id: ref.id,
            tenantId: tenantId,
            name: c.name,
            address: c.address,
            city: config.cityName,
            region: c.region,
            contactName: CONTACT_NAMES[Math.floor(Math.random() * CONTACT_NAMES.length)],
            phone1: `${config.phonePrefix}${Math.floor(Math.random() * 8999999) + 1000000}`,
            coordinates: { lat: c.lat, lng: c.lng },
            geoLocation: `https://maps.google.com/?q=${c.lat},${c.lng}`,
            color: 'blue',
            searchKey: c.name.toLowerCase(),
            createdAt: admin.firestore.FieldValue.serverTimestamp()
        };
        batch.set(ref, data);
        customers.push(data);
        usedNames.add(c.name);
    }

    // 2. Random Customers (Total 10)
    const TARGET_TOTAL = 10;
    const diff = TARGET_TOTAL - customers.length;

    const getDistanceKm = (lat1: number, lon1: number, lat2: number, lon2: number) => {
        const R = 6371;
        const dLat = (lat2 - lat1) * (Math.PI / 180);
        const dLon = (lon2 - lon1) * (Math.PI / 180);
        const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    };

    for (let i = 0; i < diff; i++) {
        const ref = db.collection('customers').doc();

        let lat = 0, lng = 0, coordAttempts = 0;
        do {
            lat = config.latRange.min + (Math.random() * (config.latRange.max - config.latRange.min));
            lng = config.lngRange.min + (Math.random() * (config.lngRange.max - config.lngRange.min));
            coordAttempts++;
        } while (getDistanceKm(lat, lng, config.warehouse.lat, config.warehouse.lng) < 0.5 && coordAttempts < 50);

        let businessName = '';
        do {
            businessName = `${GENERIC_BUSINESS_NAMES[Math.floor(Math.random() * GENERIC_BUSINESS_NAMES.length)]} ${BUSINESS_TYPES[Math.floor(Math.random() * BUSINESS_TYPES.length)]}`;
        } while (usedNames.has(businessName));
        usedNames.add(businessName);

        const data = {
            id: ref.id,
            tenantId: tenantId,
            name: businessName,
            address: `Building ${Math.floor(Math.random() * 500)}, Street ${Math.floor(Math.random() * 999)}`,
            city: config.cityName,
            region: 'Downtown',
            contactName: `${CONTACT_NAMES[Math.floor(Math.random() * CONTACT_NAMES.length)]} ${REALISTIC_NAMES[Math.floor(Math.random() * REALISTIC_NAMES.length)].split(' ').pop()}`,
            phone1: `${config.phonePrefix}${Math.floor(Math.random() * 8999999) + 1000000}`,
            coordinates: { lat, lng },
            geoLocation: `https://maps.google.com/?q=${lat},${lng}`,
            color: 'red',
            searchKey: businessName.toLowerCase(),
            createdAt: admin.firestore.FieldValue.serverTimestamp()
        };
        batch.set(ref, data);
        customers.push(data);
    }

    await batch.commit();
    console.log(`     + Created ${customers.length} rich customers.`);
    return customers; // Return for route generation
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
        // Helper to add days
        function addDays(date: Date, days: number): Date {
            const result = new Date(date);
            result.setDate(result.getDate() + days);
            return result;
        }

        async function ensureRoutes(tenantId: string, orgName: string, customers: any[], products: any[], employees: any[]) {
            console.log(`   > Seeding routes for ${orgName}...`);
            const routeBatch = db.batch();
            const startDate = new Date();
            startDate.setHours(0, 0, 0, 0);

            // Partition
            const shuffledCustomers = [...customers].sort(() => 0.5 - Math.random());
            const noAssignmentCount = Math.floor(customers.length * 0.15);
            const notDeliveredCount = Math.floor(customers.length * 0.10);
            const failedPool = shuffledCustomers.slice(noAssignmentCount, noAssignmentCount + notDeliveredCount);
            const failedIds = new Set(failedPool.map(c => c.id));
            const deliveredPool = shuffledCustomers.slice(noAssignmentCount + notDeliveredCount);
            const deliveredIds = new Set(deliveredPool.map(c => c.id));
            const assignablePool = [...failedPool, ...deliveredPool];

            let routeCount = 0;
            const DAYS_BACK = 10; // Shorter history for local dev

            for (let day = -DAYS_BACK; day <= 0; day++) {
                const date = addDays(startDate, day);
                const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
                let dailySequence = 1;

                for (const emp of employees) {
                    const ref = db.collection('routes').doc();
                    const stops = Math.floor(Math.random() * 4) + 2; // 2-5 stops
                    const selectedCusts = assignablePool.sort(() => 0.5 - Math.random()).slice(0, stops);

                    const destinations = selectedCusts.map(c => {
                        let isDone = false;
                        if (deliveredIds.has(c.id)) {
                            isDone = (day < 0) ? (Math.random() < 0.8) : (Math.random() < 0.2);
                        }
                        const numItems = Math.floor(Math.random() * 3) + 2;
                        const items = [];
                        for (let i = 0; i < numItems; i++) {
                            const p = products[i % products.length];
                            items.push({
                                productId: p.id,
                                name: p.name,
                                quantity: Math.floor(Math.random() * 5) + 1,
                                unit: p.unit || 'pcs',
                                isVerified: isDone
                            });
                        }

                        return {
                            id: uuidv4(),
                            customerId: c.id,
                            isCompleted: isDone,
                            completedAt: isDone ? new Date().toISOString() : null,
                            items: items,
                            isPacked: isDone
                        };
                    });

                    const allDone = destinations.every(d => d.isCompleted);
                    const parts = emp.name.split(' ');
                    const shortName = `${parts[0].charAt(0)}.${parts[parts.length - 1]}`;

                    routeBatch.set(ref, {
                        id: ref.id,
                        tenantId: tenantId,
                        title: `Route #${dateStr}.${dailySequence++} | ${date.toLocaleDateString()} | ${shortName}`,
                        status: allDone ? 'COMPLETED' : 'PENDING',
                        assignedTo: emp.uid, // Using uid from user creation
                        dueDate: admin.firestore.Timestamp.fromDate(date),
                        destinations: destinations,
                        createdAt: admin.firestore.FieldValue.serverTimestamp(),
                        createdBy: 'system'
                    });
                    routeCount++;
                }
            }
            await routeBatch.commit();
            console.log(`     + Created ${routeCount} rich routes.`);
        }

        // ...

        // 1. Create Organizations
        console.log('\n🏗️  CREATING ORGANIZATIONS...');
        await ensureOrg(TENANTS.ROOT);
        await ensureOrg(TENANTS.A);
        await ensureOrg(TENANTS.B);

        // 2. Create Users
        console.log('\n👥  CREATING USERS...');

        // Root
        await ensureUser({ email: 'root@gonow.sys', role: 'SUPER_ADMIN', name: 'System Root', tenantId: TENANTS.ROOT.id });

        // Tenant A (Fast Logistics) - Amman, Auto Industry
        const adminA = await ensureUser({ email: 'admin@fast.log', role: 'ADMINISTRATOR', name: 'Fast Admin', tenantId: TENANTS.A.id });
        const managerA = await ensureUser({ email: 'manager@fast.log', role: 'MANAGER', name: 'Fast Manager', tenantId: TENANTS.A.id });
        const driverA1 = await ensureUser({ email: 'driver1@fast.log', role: 'EMPLOYEE', name: 'Karim Driver', tenantId: TENANTS.A.id });
        const driverA2 = await ensureUser({ email: 'driver2@fast.log', role: 'EMPLOYEE', name: 'Rami Driver', tenantId: TENANTS.A.id });

        // Tenant B (Slow Movers) - Dubai, General Industry
        const adminB = await ensureUser({ email: 'admin@slow.move', role: 'ADMINISTRATOR', name: 'Slow Admin', tenantId: TENANTS.B.id });
        const managerB = await ensureUser({ email: 'manager@slow.move', role: 'MANAGER', name: 'Slow Manager', tenantId: TENANTS.B.id });
        const driverB1 = await ensureUser({ email: 'driver1@slow.move', role: 'EMPLOYEE', name: 'John Driver', tenantId: TENANTS.B.id });

        // Test Users
        console.log('\n🧪  CREATING TEST USERS...');
        await ensureUser({ email: 'test@fast-log.com', role: 'ADMINISTRATOR', name: 'Test User A', tenantId: TENANTS.A.id });
        await ensureUser({ email: 'test@slow-move.com', role: 'ADMINISTRATOR', name: 'Test User B', tenantId: TENANTS.B.id });

        // 3. Create Tenant Data (Products/Customers/Routes)
        console.log('\n📦  CREATING TENANT DATA...');

        // Tenant A Data
        const prodsA = await ensureProducts(TENANTS.A.id, TENANTS.A.name, 'auto');
        const custsA = await ensureCustomers(TENANTS.A.id, TENANTS.A.name, 'Amman, Jordan');
        await ensureAppIssues(TENANTS.A.id, TENANTS.A.name);
        await ensureVehicles(TENANTS.A.id, TENANTS.A.name);

        // Needed for route gen
        const employeesA: any[] = [];
        if (driverA1) employeesA.push({ uid: driverA1, name: 'Karim Driver' });
        if (driverA2) employeesA.push({ uid: driverA2, name: 'Rami Driver' });

        await ensureRoutes(TENANTS.A.id, TENANTS.A.name, custsA, prodsA, employeesA);


        // Tenant B Data
        const prodsB = await ensureProducts(TENANTS.B.id, TENANTS.B.name, 'general');
        const custsB = await ensureCustomers(TENANTS.B.id, TENANTS.B.name, 'Dubai, UAE');
        await ensureAppIssues(TENANTS.B.id, TENANTS.B.name);
        await ensureVehicles(TENANTS.B.id, TENANTS.B.name);

        const employeesB: any[] = [];
        if (driverB1) employeesB.push({ uid: driverB1, name: 'John Driver' });

        await ensureRoutes(TENANTS.B.id, TENANTS.B.name, custsB, prodsB, employeesB);

    } catch (error) {
        console.error('\n❌ Seeding failed:', error);
        process.exit(1);
    }

    console.log('\n=============================================');
    console.log('🎉  FULL RICH SEEDING COMPLETE');
    console.log('=============================================\n');
    process.exit(0);
}

seedUsers();
