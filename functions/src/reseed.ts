import { onCall, HttpsError } from "firebase-functions/v2/https";
import { getStorage } from "firebase-admin/storage";
import * as admin from 'firebase-admin';
import * as crypto from 'crypto';
import * as path from 'path';
import { Jimp, loadFont } from "jimp";

const JimpAny: any = Jimp;

// Initialize admin if not already
if (admin.apps.length === 0) {
    admin.initializeApp();
}

const db = admin.firestore();
const auth = admin.auth();

// --- TYPES ---
type Industry = 'general' | 'auto' | 'pharma' | 'construction' | 'qameh';
type City = 'Dubai, UAE' | 'Amman, Jordan' | 'Doha, Qatar' | 'Riyadh, KSA';

interface SeedingOptions {
    industry: Industry;
    city: City;
    numCustomers: number;
    numProducts: number;
    numEmployees: number;
    daysBack: number;
    routesPerEmployee: number;
    customersPerRouteMax: number;
    warehouseLocation?: {
        name: string;
        lat: number;
        lng: number;
        geo: string;
    };
}

const DEFAULT_OPTIONS: SeedingOptions = {
    industry: 'general',
    city: 'Amman, Jordan',
    numCustomers: 10,
    numProducts: 55,
    numEmployees: 5,
    daysBack: 510,
    routesPerEmployee: 1,
    customersPerRouteMax: 5,
};

// --- DATA CONSTANTS ---

const CITY_CONFIGS: Record<City, any> = {
    'Amman, Jordan': {
        latRange: { min: 31.90, max: 32.05 },
        lngRange: { min: 35.85, max: 36.00 },
        phonePrefix: '+9627',
        cityName: 'Amman',
        countryName: 'Jordan',
        warehouse: {
            name: 'Amman Distribution Hub',
            lat: 31.9442,
            lng: 35.8856,
            geo: 'https://maps.google.com/?q=31.9442,35.8856'
        },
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
        warehouse: {
            name: 'Jebel Ali Logistics Center',
            lat: 24.9857,
            lng: 55.0844,
            geo: 'https://maps.google.com/?q=24.9857,55.0844'
        },
        baseCustomers: [
            { name: 'Spinneys', address: 'Sheikh Zayed Rd', region: 'Al Barsha', lat: 25.1150, lng: 55.1950 },
            { name: 'Waitrose', address: 'Dubai Mall', region: 'Downtown Dubai', lat: 25.1970, lng: 55.2790 },
            { name: 'Choithrams', address: 'Marina Promenade', region: 'Dubai Marina', lat: 25.0680, lng: 55.1310 },
            { name: 'Union Coop', address: 'Al Wasl Rd', region: 'Jumeirah', lat: 25.1850, lng: 55.2250 }
        ]
    },
    'Doha, Qatar': {
        latRange: { min: 25.20, max: 25.40 },
        lngRange: { min: 51.45, max: 51.65 },
        phonePrefix: '+974',
        cityName: 'Doha',
        countryName: 'Qatar',
        warehouse: {
            name: 'Doha Industrial Phase 1',
            lat: 25.1956,
            lng: 51.4423,
            geo: 'https://maps.google.com/?q=25.1956,51.4423'
        },
        baseCustomers: [
            { name: 'Al Meera', address: 'Al Mansoura St', region: 'Al Mansoura', lat: 25.2700, lng: 51.5400 },
            { name: 'LuLu Hypermarket', address: 'D-Ring Rd', region: 'Old Airport', lat: 25.2450, lng: 51.5550 },
            { name: 'Monoprix', address: 'Doha Festival City', region: 'Umm Salal', lat: 25.3650, lng: 51.4450 },
            { name: 'Family Food Centre', address: 'Al Mirqab St', region: 'Al Mirqab', lat: 25.2750, lng: 51.5050 }
        ]
    },
    'Riyadh, KSA': {
        latRange: { min: 24.60, max: 24.85 },
        lngRange: { min: 46.55, max: 46.85 },
        phonePrefix: '+9665',
        cityName: 'Riyadh',
        countryName: 'KSA',
        warehouse: {
            name: 'Riyadh Central Distribution',
            lat: 24.7136,
            lng: 46.6753,
            geo: 'https://maps.google.com/?q=24.7136,46.6753'
        },
        baseCustomers: [
            { name: 'Panda', address: 'Takhassusi St', region: 'Al Maather', lat: 24.6850, lng: 46.6650 },
            { name: 'Tamimi Markets', address: 'King Abdullah Rd', region: 'Al Wurud', lat: 24.7350, lng: 46.6850 },
            { name: 'Danube', address: 'Panorama Mall', region: 'Al Mathar', lat: 24.7010, lng: 46.6620 },
            { name: 'Othaim Markets', address: 'Khurais Rd', region: 'Al Rawdah', lat: 24.7450, lng: 46.7850 }
        ]
    }
};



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

const GENERIC_BUSINESS_NAMES = [
    'Golden Star', 'Desert Rose', 'Blue Ocean', 'Skyline', 'Pearl Harbor',
    'Zayani', 'Modern Vision', 'Elite', 'Prime', 'Superior',
    'Global', 'Universal', 'Fast Track', 'Reliable', 'Quick Stop',
    'Falcon', 'Arabian', 'Oasis', 'Sands', 'Dunes',
    'Metro', 'City Center', 'Town Square', 'Village', 'Corner Shop',
    'Fresh Market', 'Daily Needs', 'Quick Buy', 'Value Store', 'Super Saver',
    'The Warehouse', 'Logistics Pro', 'Supply Chain', 'Trade Hub', 'Export Gate'
];

const BUSINESS_TYPES = ['Trading', 'Trading & Contracting', 'Services', 'Commercial', 'General Store', 'Market', 'Hypermarket', 'Wholesale', 'Retail', 'Group'];

const CONTACT_NAMES = [
    'Mohammed', 'Ahmed', 'Ali', 'Hassan', 'Ibrahim', 'Yousef', 'Saeed', 'Omar', 'Khalid', 'Jassim',
    'Rajesh', 'Suresh', 'Amit', 'Vijay', 'Deepak', 'Rahul', 'Anand', 'Sanjay', 'Karthik', 'Balaji',
    'John', 'Robert', 'Michael', 'David', 'William', 'Richard', 'Joseph', 'Thomas', 'Charles', 'Christopher'
];

const PRODUCT_ADJECTIVES = [
    'Premium', 'Ultra', 'Super', 'Pro', 'Classic', 'Elite', 'Luxury', 'Essential', 'Advanced', 'Pure',
    'Organic', 'Natural', 'Heavy Duty', 'Eco-Friendly', 'High Performance', 'Industrial', 'Commercial', 'Domestic', 'Custom', 'Signature',
    'Genuine', 'Authentic', 'Certified', 'Standard', 'Deluxe'
];

// --- STORAGE HELPERS ---

async function clearStorage() {
    console.log("Clearing default storage bucket...");
    try {
        const bucket = getStorage().bucket();
        await bucket.deleteFiles({ prefix: '' });
        console.log("Storage cleared.");
    } catch (e) {
        console.warn("Storage clear warning (might be empty or permissions issue):", e);
    }
}

async function clearAllCollections() {
    console.log("Dynamically clearing ALL collections...");
    const collections = await db.listCollections();
    for (const collection of collections) {
        // Skip system/metadata collections if necessary
        // We will skip 'users' to let clearAllUsersExcept handle it safely (preserving admin)
        if (collection.id === 'users') continue;

        console.log(`Clearing collection: ${collection.id}`);
        await clearCollection(collection.id);
    }
}

async function uploadProofImage(routeId: string, stopId: string, customerName: string, dateStr: string, lat: number, lng: number, cityName: string, driverName: string): Promise<string> {
    const bucket = getStorage().bucket();

    // Parse dateStr (YYYYMMDD) for Hive partitioning
    const yyyy = dateStr.substring(0, 4);
    const mm = dateStr.substring(4, 6);
    const dd = dateStr.substring(6, 8);
    const sanitizedCity = cityName.replace(/[^a-zA-Z0-9]/g, '');

    // Hive-style Path: proofs/city=Amman/year=2026/month=01/day=21/routeId/Filename.png
    const sanitizedName = customerName.replace(/[^a-zA-Z0-9]/g, '_');
    const sanitizedDriver = driverName.replace(/[^a-zA-Z0-9]/g, '_');
    const fileName = `${sanitizedCity}_${yyyy}_${mm}_${dd}_${routeId}_${sanitizedDriver}_${sanitizedName}_${stopId}.png`;
    const filePath = `proofs/city=${sanitizedCity}/year=${yyyy}/month=${mm}/day=${dd}/${routeId}/${fileName}`;

    console.log(`[DEBUG] uploadProofImage: Start ${filePath}`);
    const file = bucket.file(filePath);
    const token = crypto.randomUUID();

    try {
        // 1. Load Realistic "Supermarket Shelf" Background
        const bgPath = path.resolve(__dirname, './assets/shelf_bg.png');
        // @ts-ignore
        const image = await Jimp.read(bgPath);
        // Resize to a standard size for consistency (3:2 ratio)
        image.resize({ w: 600, h: 400 });
        console.log(`[DEBUG] uploadProofImage: Realistic background loaded and resized`);


        try {
            // Load font locally from assets
            const fontPath = path.resolve(__dirname, './assets/fonts/open-sans-16-white.fnt');
            const font = await loadFont(fontPath);

            const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
            const metadataText = `CUST: ${customerName}\nDRV:  ${driverName}\nDATE: ${timestamp}\nRT:   ${routeId}`;

            // @ts-ignore
            const bgBox = new Jimp({ width: 350, height: 100, color: '#000000AA' });
            image.composite(bgBox, 5, 295);
            // @ts-ignore
            image.print({ font, x: 15, y: 305, text: metadataText });

        } catch (fontError) {
            console.warn("Font loading/printing failed, generating proof without text.", fontError);
        }

        const mime = JimpAny.MIME_PNG || "image/png";
        // @ts-ignore
        const buffer = await image.getBuffer(mime);

        await file.save(buffer, {
            metadata: {
                contentType: 'image/png',
                metadata: { firebaseStorageDownloadTokens: token }
            }
        });
        console.log(`[DEBUG] uploadProofImage: Saved to Storage ${filePath}`);

        const bucketName = bucket.name;
        return `https://firebasestorage.googleapis.com/v0/b/${bucketName}/o/${encodeURIComponent(filePath)}?alt=media&token=${token}`;

    } catch (e) {
        console.error(`Failed to generate procedural proof image for ${stopId}, falling back.`, e);
        return `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/fallback.png?alt=media`;
    }
}

function addDays(date: Date, days: number): Date {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
}

function chunkArray<T>(array: T[], size: number): T[][] {
    const result = [];
    for (let i = 0; i < array.length; i += size) {
        result.push(array.slice(i, i + size));
    }
    return result;
}

async function ensureUser(email: string, role: string, name: string, phonePrefix: string = '+9627') {
    const password = process.env.SEED_USER_PASSWORD;

    if (!password) {
        throw new Error("SEED_USER_PASSWORD is not set in the environment variables.");
    }
    let uid = "";

    try {
        const userRecord = await auth.getUserByEmail(email);
        uid = userRecord.uid;
        if (userRecord.displayName !== name) {
            await auth.updateUser(uid, { displayName: name });
        }
    } catch (e: any) {
        if (e.code === 'auth/user-not-found') {
            const userRecord = await auth.createUser({ email, password, displayName: name, emailVerified: true });
            uid = userRecord.uid;
        } else {
            console.error(`EnsureUser Error for ${email}:`, e);
            throw e;
        }
    }

    const userRef = db.collection('users').doc(uid);
    await userRef.set({
        id: uid,
        uid: uid,
        name: name,
        email: email,
        role: role,
        phoneNumber: `${phonePrefix}${Math.floor(Math.random() * 89999999) + 10000000}`,
        createdAt: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true });

    return { uid, name };
}

async function clearAllUsersExcept(adminEmail: string) {
    console.log(`Clearing all users except: ${adminEmail}`);

    // 1. Clear Auth Users
    let nextPageToken;
    do {
        const listUsersResult: admin.auth.ListUsersResult = await auth.listUsers(1000, nextPageToken);
        const usersToDelete = listUsersResult.users.filter(u => u.email !== adminEmail);

        if (usersToDelete.length > 0) {
            const deleteResults = await auth.deleteUsers(usersToDelete.map(u => u.uid));
            console.log(`Deleted ${deleteResults.successCount} Auth users. Failures: ${deleteResults.failureCount}`);
        }

        nextPageToken = listUsersResult.pageToken;
    } while (nextPageToken);

    // 2. Clear Firestore Users
    const snapshot = await db.collection('users').get();
    const BATCH_SIZE = 400;
    let batch = db.batch();
    let count = 0;

    for (const doc of snapshot.docs) {
        if (doc.data().email !== adminEmail) {
            batch.delete(doc.ref);
            count++;

            if (count % BATCH_SIZE === 0) {
                await batch.commit();
                batch = db.batch();
            }
        }
    }

    if (count % BATCH_SIZE !== 0) {
        await batch.commit();
    }
    console.log(`Deleted ${count} Firestore user profiles.`);
}

async function clearCollection(collectionName: string) {
    console.log(`Clearing collection: ${collectionName}`);
    const snapshot = await db.collection(collectionName).get();
    if (snapshot.empty) return;

    const BATCH_SIZE = 400;
    const batches = [];
    let currentBatch = db.batch();
    let count = 0;

    snapshot.docs.forEach((doc) => {
        currentBatch.delete(doc.ref);
        count++;
        if (count % BATCH_SIZE === 0) {
            batches.push(currentBatch.commit());
            currentBatch = db.batch();
        }
    });

    if (count % BATCH_SIZE !== 0) {
        batches.push(currentBatch.commit());
    }

    await Promise.all(batches);
    console.log(`Cleared ${count} docs from ${collectionName}`);
}

// --- MAIN FUNCTION ---

// Standalone function for CLI or tests
export async function reseedDatabase(inputOptions: Partial<SeedingOptions>) {
    const options = { ...DEFAULT_OPTIONS, ...inputOptions } as SeedingOptions;
    console.log("Starting reseedDatabase with options:", JSON.stringify(options));

    try {
        // --- STEP 0: CLEANUP USERS (EXCEPT ADMIN) ---
        console.log("STEP 0: Cleaning up existing users...");
        await clearAllUsersExcept('admin@thewarehouse.com');

        const config = CITY_CONFIGS[options.city || 'Amman, Jordan'];
        console.log(`Using city config for: ${options.city}`);

        // --- STEP 1: AUTH & USER SYNC ---
        console.log("STEP 1: Recreating users...");
        const employees: { id: string, name: string }[] = [];

        const shuffledNames = [...REALISTIC_NAMES].sort(() => 0.5 - Math.random());

        await ensureUser('admin@thewarehouse.com', 'ADMINISTRATOR', shuffledNames[0], config.phonePrefix);
        await ensureUser('manager@thewarehouse.com', 'MANAGER', shuffledNames[1], config.phonePrefix);

        const employeeConfigs = [];
        for (let i = 1; i <= options.numEmployees; i++) {
            // Start from index 2 to avoid duplicate with Admin/Manager
            const empName = shuffledNames[(i + 1) % shuffledNames.length];
            employeeConfigs.push({ email: `employee${i}@thewarehouse.com`, role: 'EMPLOYEE', name: empName });
        }

        const chunks = chunkArray(employeeConfigs, 5);
        for (const chunk of chunks) {
            const results = await Promise.all(chunk.map(c => ensureUser(c.email, c.role, c.name, config.phonePrefix)));
            employees.push(...results.map(r => ({ id: r.uid, name: r.name })));
        }
        console.log("STEP 1 COMPLETE: Users recreated.");

        // --- STEP 2: CLEAR DATA AND SET WAREHOUSE ---
        console.log("STEP 2: Clearing data collections and updating config...");
        // Use dynamic clearing for "everything"
        await clearAllCollections();

        // Clear Storage
        await clearStorage();

        // Update Warehouse in config/settings
        // PRIORITY: Use custom warehouse from options if provided, otherwise fallback to city default
        const targetWarehouse = options.warehouseLocation || {
            name: config.warehouse.name,
            lat: config.warehouse.lat,
            lng: config.warehouse.lng,
            geo: config.warehouse.geo || `https://maps.google.com/?q=${config.warehouse.lat},${config.warehouse.lng}`
        };

        await db.collection('config').doc('settings').set({
            warehouseLocation: {
                name: targetWarehouse.name,
                coordinates: { lat: targetWarehouse.lat, lng: targetWarehouse.lng },
                geoLocation: targetWarehouse.geo
            }
        }, { merge: true });
        console.log("STEP 2 COMPLETE: Data cleared and warehouse set to:", targetWarehouse.name);

        // --- STEP 3: CUSTOMERS ---
        console.log("STEP 3: Seeding customers...");
        const customers = [];
        let custBatch = db.batch();

        // 3a. Seed Base Customers for the city
        const cityBaseCustomers = config.baseCustomers || [];
        for (const c of cityBaseCustomers) {
            const ref = db.collection('customers').doc();
            const data = {
                id: ref.id,
                name: c.name,
                address: c.address,
                city: config.cityName,
                region: c.region,
                contactName: CONTACT_NAMES[Math.floor(Math.random() * CONTACT_NAMES.length)],
                phone1: `${config.phonePrefix}${Math.floor(Math.random() * 8999999) + 1000000}`,
                coordinates: { lat: c.lat, lng: c.lng },
                geoLocation: `https://maps.google.com/?q=${c.lat},${c.lng}`,
                color: ['blue', 'red', 'green', 'orange', 'purple', 'indigo', 'rose'][Math.floor(Math.random() * 7)]
            };
            custBatch.set(ref, data);
            customers.push(data);
        }

        // 3b. Seed Random Customers
        const diff = Math.max(0, options.numCustomers - cityBaseCustomers.length);
        const usedBusinessNames = new Set(cityBaseCustomers.map((c: any) => c.name));

        for (let i = 0; i < diff; i++) {
            const ref = db.collection('customers').doc();
            // Generate Safe Coordinates (Avoid Warehouse Overlap)
            let lat = 0, lng = 0;
            let coordAttempts = 0;
            const MIN_DIST_KM = 0.5; // Ensure at least 500m away from warehouse

            const getDistanceKm = (lat1: number, lon1: number, lat2: number, lon2: number) => {
                const R = 6371; // Radius of the earth in km
                const dLat = (lat2 - lat1) * (Math.PI / 180);
                const dLon = (lon2 - lon1) * (Math.PI / 180);
                const a =
                    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
                    Math.sin(dLon / 2) * Math.sin(dLon / 2);
                const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
                return R * c;
            };

            do {
                lat = config.latRange.min + (Math.random() * (config.latRange.max - config.latRange.min));
                lng = config.lngRange.min + (Math.random() * (config.lngRange.max - config.lngRange.min));
                coordAttempts++;
            } while (getDistanceKm(lat, lng, targetWarehouse.lat, targetWarehouse.lng) < MIN_DIST_KM && coordAttempts < 50);


            // Generate Unique Business Name
            let businessName = '';
            let attempts = 0;
            do {
                const prefix = GENERIC_BUSINESS_NAMES[Math.floor(Math.random() * GENERIC_BUSINESS_NAMES.length)];
                const type = BUSINESS_TYPES[Math.floor(Math.random() * BUSINESS_TYPES.length)];
                businessName = `${prefix} ${type}`;
                attempts++;
            } while (usedBusinessNames.has(businessName) && attempts < 100);
            usedBusinessNames.add(businessName);

            // Generate Unique Contact Name
            const firstName = CONTACT_NAMES[Math.floor(Math.random() * CONTACT_NAMES.length)];
            const lastName = REALISTIC_NAMES[Math.floor(Math.random() * REALISTIC_NAMES.length)].split(' ').pop();
            const contactName = `${firstName} ${lastName}`;

            const data = {
                id: ref.id,
                name: businessName,
                address: `Building ${Math.floor(Math.random() * 500)}, Street ${Math.floor(Math.random() * 999)}, ${config.cityName}`,
                city: config.cityName,
                region: ['Abdoun', 'Shmeisani', 'Sweifieh', 'Jabal Amman', 'Khalda', 'Marina', 'Downtown', 'Airport', 'West Bay'][Math.floor(Math.random() * 9)],
                contactName: contactName,
                phone1: `${config.phonePrefix}${Math.floor(Math.random() * 8999999) + 1000000}`,
                coordinates: { lat, lng },
                geoLocation: `https://maps.google.com/?q=${lat},${lng}`,
                color: ['blue', 'red', 'green', 'orange', 'purple', 'indigo', 'rose'][Math.floor(Math.random() * 7)]
            };
            custBatch.set(ref, data);
            customers.push(data);
        }
        await custBatch.commit();
        console.log("STEP 3 COMPLETE: Customers seeded.");

        // --- STEP 4: PRODUCTS ---
        console.log("STEP 4: Seeding products...");
        const prodBatch = db.batch();

        let baseProds: any[] = [
            { name: "Premium A4 Paper", sku: "OFF-001", price: 12.50, unit: "box", category: 'General' },
            { name: "Ballpoint Pens", sku: "OFF-002", price: 5.00, unit: "pack", category: 'General' },
            { name: "Desk Chair", sku: "FUR-001", price: 150.00, unit: "pcs", category: 'Furniture' },
            { name: "Coffee Beans", sku: "GRO-001", price: 20.00, unit: "bag", category: 'Groceries' }
        ];

        if (options.industry === 'auto') {
            baseProds = [
                { name: "Synthetic Engine Oil 5W-30", sku: "OIL-001", price: 35.00, unit: "liter", category: 'Lubricants' },
                { name: "Brake Pad Set - Front", sku: "BRK-001", price: 120.00, unit: "set", category: 'Braking' },
                { name: "12V Car Battery", sku: "BAT-001", price: 250.00, unit: "pcs", category: 'Electrical' },
                { name: "Air Filter", sku: "FLT-001", price: 45.00, unit: "pcs", category: 'Filters' }
            ];
        } else if (options.industry === 'pharma') {
            baseProds = [
                { name: "Paracetamol 500mg", sku: "MED-001", price: 15.00, unit: "pack", category: 'Meds' },
                { name: "Surgical Masks", sku: "PPE-001", price: 25.00, unit: "box", category: 'PPE' },
                { name: "Hand Sanitizer 500ml", sku: "SNT-001", price: 12.00, unit: "bottle", category: 'Hygiene' },
                { name: "Vitamin C Supplements", sku: "VIT-001", price: 40.00, unit: "bottle", category: 'Supplements' }
            ];
        } else if (options.industry === 'construction') {
            baseProds = [
                { name: "Portland Cement 50kg", sku: "CON-001", price: 14.00, unit: "bag", category: 'Materials' },
                { name: "Steel Rebar 12mm", sku: "CON-002", price: 2200.00, unit: "ton", category: 'Metal' },
                { name: "PVC Pipe 4 inch", sku: "CON-003", price: 30.00, unit: "pcs", category: 'Plumbing' },
                { name: "Safety Helmet", sku: "PPE-002", price: 55.00, unit: "pcs", category: 'Safety' }
            ];
        } else if (options.industry === 'qameh') {
            baseProds = [
                { name: "Cracked Wheat (Jareesh)", sku: "GRN-001", price: 18.00, unit: "bag", category: 'Grains' },
                { name: "Local Red Soft Wheat Flour", sku: "FLR-001", price: 22.00, unit: "bag", category: 'Flour' },
                { name: "Local Durum Kernels", sku: "GRN-002", price: 25.00, unit: "bag", category: 'Grains' },
                { name: "Local Whole Durum Wheat Flour", sku: "FLR-002", price: 24.00, unit: "bag", category: 'Flour' },
                { name: "Local Barley Flour", sku: "FLR-003", price: 20.00, unit: "bag", category: 'Flour' },
                { name: "Local Durum Semolina", sku: "FLR-004", price: 28.00, unit: "bag", category: 'Flour' },
                { name: "Cocoa Flavor Local Wheat Energy Bars", sku: "SNK-001", price: 5.00, unit: "pcs", category: 'Snacks' }
            ];
        }

        const seededProducts: any[] = [];
        const shuffledAdjectives = [...PRODUCT_ADJECTIVES].sort(() => 0.5 - Math.random());

        for (let i = 0; i < options.numProducts; i++) {
            const baseIndex = i % baseProds.length;
            const adjIndex = Math.floor(i / baseProds.length);
            const base = baseProds[baseIndex];
            const ref = db.collection('products').doc();
            const inStock = Math.random() > 0.15;

            // If we run out of base products, add an adjective to the name
            const variantName = adjIndex > 0 && adjIndex <= shuffledAdjectives.length
                ? `${shuffledAdjectives[adjIndex - 1]} ${base.name}`
                : base.name;

            const productData = {
                ...base,
                id: ref.id,
                name: variantName,
                quantity: inStock ? Math.floor(Math.random() * 500) : 0,
                inStock: inStock,
                searchKey: variantName.toLowerCase(),
                createdAt: admin.firestore.FieldValue.serverTimestamp()
            };
            prodBatch.set(ref, productData);
            seededProducts.push(productData);
        }
        await prodBatch.commit();
        console.log("STEP 4 COMPLETE: Products seeded.");

        // --- STEP 5: ROUTES ---
        console.log("STEP 5: Seeding routes...");
        let routeCount = 0;
        let routeBatch = db.batch();
        let batchOpCount = 0;
        const BATCH_LIMIT = 400;
        const startDate = new Date();
        startDate.setHours(0, 0, 0, 0);

        // Partition customers for specific reporting ratios:
        // Bucket A (75%): Delivered (at least one 'Done' stop in history)
        // Bucket B (10%): Not Delivered (Assigned but NEVER marked 'Done')
        // Bucket C (15%): No Assignment (Never assigned to any route)
        const shuffledCustomers = [...customers].sort(() => 0.5 - Math.random());
        const noAssignmentCount = Math.floor(options.numCustomers * 0.15);
        const notDeliveredCount = Math.floor(options.numCustomers * 0.10);

        const failedPool = shuffledCustomers.slice(noAssignmentCount, noAssignmentCount + notDeliveredCount);
        const failedIds = new Set(failedPool.map(c => c.id));

        const deliveredPool = shuffledCustomers.slice(noAssignmentCount + notDeliveredCount);
        const deliveredIds = new Set(deliveredPool.map(c => c.id));

        // Only Bucket A and B customers get assigned to routes
        const assignablePool = [...failedPool, ...deliveredPool];

        for (let day = -options.daysBack; day <= 0; day++) {
            const date = addDays(startDate, day);
            const yyyy = date.getFullYear();
            const mm = String(date.getMonth() + 1).padStart(2, '0');
            const dd = String(date.getDate()).padStart(2, '0');
            const dateStr = `${yyyy}${mm}${dd}`;

            let dailySequence = 1;
            const routesLimit = options.routesPerEmployee;

            for (const emp of employees) {
                for (let r = 0; r < routesLimit; r++) {
                    const routeId = `${dateStr}.${dailySequence++}`;
                    const ref = db.collection('routes').doc();

                    // Determine stops based on customersPerRouteMax (Default min 2, max specified)
                    const maxStops = options.customersPerRouteMax || 5;
                    // Formula: Random between 2 and Max
                    const stops = Math.floor(Math.random() * (maxStops - 2 + 1)) + 2;

                    // Pick stops ONLY from the assignable pool (Bucket A & B)
                    const selectedCusts = assignablePool.sort(() => 0.5 - Math.random()).slice(0, stops);

                    const destinations = await Promise.all(selectedCusts.map(async (c) => {
                        let isDone = false;
                        if (deliveredIds.has(c.id)) {
                            // Bucket A: 80% completion rate for history
                            isDone = (day < 0) ? (Math.random() < 0.80) : (Math.random() < 0.2);
                        } else if (failedIds.has(c.id)) {
                            // Bucket B: Assigned but ALWAYS incomplete
                            isDone = false;
                        }

                        // Pick 2-4 random items
                        const numItems = Math.floor(Math.random() * 3) + 2;
                        const items = [];
                        const availableProds = [...seededProducts].sort(() => 0.5 - Math.random());
                        for (let i = 0; i < numItems; i++) {
                            const p = availableProds[i];
                            items.push({
                                productId: p.id,
                                name: p.name,
                                quantity: Math.floor(Math.random() * 10) + 1,
                                unit: p.unit,
                                isVerified: isDone
                            });
                        }

                        // Determine proof URL dynamically to avoid timeouts
                        // Only generate real files for the last 7 days to prevent timeout
                        let proofUrl = "";
                        const stopId = crypto.randomUUID();

                        if (isDone && Math.random() < 0.5) {
                            if (day >= -7) {
                                console.log(`[DEBUG] Generating proof for day ${day}, route ${ref.id}, stop ${stopId}`);
                                console.log(`[DEBUG] Generating proof for day ${day}, route ${ref.id}, stop ${stopId}`);
                                proofUrl = await uploadProofImage(routeId, stopId, c.name, dateStr, c.coordinates.lat, c.coordinates.lng, config.cityName, emp.name);
                            }
                        }

                        return {
                            id: stopId,
                            customerId: c.id,
                            isCompleted: isDone,
                            completedAt: isDone ? new Date().toISOString() : null,
                            photos: proofUrl ? [proofUrl] : [],
                            items: items,
                            isPacked: isDone || Math.random() < 0.5
                        };
                    }));
                    const allDone = destinations.every(d => d.isCompleted);
                    const parts = emp.name.split(' ');
                    const shortName = `${parts[0].charAt(0)}.${parts[parts.length - 1]}`;



                    routeBatch.set(ref, {
                        id: ref.id,
                        title: `Route #${routeId} | ${date.toLocaleDateString('en-US')} | ${shortName}`,
                        status: allDone ? 'COMPLETED' : 'PENDING',
                        assignedTo: emp.id,
                        dueDate: admin.firestore.Timestamp.fromDate(date),
                        destinations: destinations,
                        createdAt: admin.firestore.FieldValue.serverTimestamp(),
                        createdBy: 'system'
                    });
                    routeCount++;
                    batchOpCount++;
                    if (batchOpCount >= BATCH_LIMIT) {
                        await routeBatch.commit();
                        routeBatch = db.batch();
                        batchOpCount = 0;
                    }
                }
            }
        }
        if (batchOpCount > 0) await routeBatch.commit();
        console.log("STEP 5 COMPLETE: Routes seeded.");

        // --- STEP 6: ISSUES ---
        console.log("STEP 6: Seeding issues...");
        const issueBatch = db.batch();
        const ISSUES = [
            { description: "App crashes when trying to upload a photo.", severity: "HIGH", status: "PENDING" },
            { description: "Map pin off for Rex Bakery.", severity: "LOW", status: "CLOSED" }
        ];
        for (const issue of ISSUES) {
            const ref = db.collection('app_issues').doc();
            issueBatch.set(ref, { ...issue, id: ref.id, reportedAt: admin.firestore.Timestamp.now() });
        }
        await issueBatch.commit();
        await issueBatch.commit();
        console.log("STEP 6 COMPLETE: Issues seeded.");

        // --- STEP 7: VEHICLES ---
        console.log("STEP 7: Seeding vehicles...");
        await clearCollection('vehicles'); // Use existing clearCollection helper
        const vehicleBatch = db.batch();
        const VEHICLE_TYPES = ['TRUCK', 'VAN', 'BIKE', 'CAR'];
        const VEHICLE_STATUSES = ['ACTIVE', 'MAINTENANCE', 'INACTIVE'];
        const MAKES = {
            'TRUCK': ['Mercedes', 'Volvo', 'Isuzu', 'Hino'],
            'VAN': ['Toyota', 'Ford', 'Hyundai', 'Nissan'],
            'BIKE': ['Honda', 'Yamaha', 'Suzuki', 'TVS'],
            'CAR': ['Toyota', 'Hyundai', 'Kia', 'Nissan']
        } as const;

        const MODELS = {
            'Mercedes': ['Actros', 'Atego'],
            'Volvo': ['FH16', 'FMX'],
            'Isuzu': ['N-Series', 'F-Series'],
            'Hino': ['300 Series', '500 Series'],
            'Toyota': ['HiAce', 'Hilux', 'Corolla'],
            'Ford': ['Transit', 'Ranger'],
            'Hyundai': ['H-1', 'Elantra'],
            'Nissan': ['Urvan', 'Sunny'],
            'Honda': ['Activa', 'CG125'],
            'Yamaha': ['YBR', 'Saluto'],
            'Suzuki': ['Gixxer', 'Access'],
            'TVS': ['HLX', 'Apache'],
            'Kia': ['Cerato', 'Picanto']
        };

        const NUM_VEHICLES = 8;

        for (let i = 0; i < NUM_VEHICLES; i++) {
            const ref = db.collection('vehicles').doc();
            const type = VEHICLE_TYPES[Math.floor(Math.random() * VEHICLE_TYPES.length)] as keyof typeof MAKES;
            const make = MAKES[type][Math.floor(Math.random() * MAKES[type].length)];
            // @ts-ignore
            const model = MODELS[make][Math.floor(Math.random() * MODELS[make].length)];
            const status = VEHICLE_STATUSES[Math.floor(Math.random() * VEHICLE_STATUSES.length)];

            // Assign to random employee if Active, else unassigned
            const assignedTo = (status === 'ACTIVE' && Math.random() > 0.3)
                ? employees[Math.floor(Math.random() * employees.length)].id
                : null;

            const generateVehicleId = () => {
                const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
                const prefix = Array.from({ length: 3 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
                const suffix = Math.floor(Math.random() * 900) + 100; // 100-999
                return `${prefix}-${suffix}`;
            };

            const vehicleData = {
                id: ref.id,
                name: generateVehicleId(),
                licensePlate: `${Math.floor(Math.random() * 99)}-${Math.floor(Math.random() * 99999)}`,
                type: type,
                status: status,
                assignedTo: assignedTo || null,
                createdAt: admin.firestore.FieldValue.serverTimestamp(),
                make: make,
                model: model,
                year: 2018 + Math.floor(Math.random() * 6), // 2018-2023
                vin: crypto.randomBytes(9).toString('hex').toUpperCase(),
                mileage: Math.floor(Math.random() * 150000) + 5000,
                maintenanceDate: status === 'MAINTENANCE' ? new Date() : null,
                maintenanceNotes: status === 'MAINTENANCE' ? 'Scheduled service check' : null
            };
            vehicleBatch.set(ref, vehicleData);

            // Seed Maintenance Records for this vehicle
            const numMaintenance = 2 + Math.floor(Math.random() * 4); // 2-5 records
            for (let m = 0; m < numMaintenance; m++) {
                const mRef = db.collection('vehicles').doc(ref.id).collection('maintenance').doc();
                const mTypes = ['OIL_CHANGE', 'TIRE_ROTATION', 'BRAKE_SERVICE', 'INSPECTION', 'BATTERY', 'REPAIR', 'OTHER'];
                const mType = mTypes[Math.floor(Math.random() * mTypes.length)];

                // Random date within the last 2 years
                const mDate = new Date();
                mDate.setDate(mDate.getDate() - (Math.floor(Math.random() * 730)));

                const mData = {
                    id: mRef.id,
                    vehicleId: ref.id,
                    type: mType,
                    date: admin.firestore.Timestamp.fromDate(mDate),
                    cost: Math.floor(Math.random() * 500) + 50, // 50-550
                    provider: ['Quick Service Center', 'Main Authorized Workshop', 'Desert Garage', 'Elite Auto Care'][Math.floor(Math.random() * 4)],
                    mileageAtService: Math.max(5000, vehicleData.mileage - (Math.floor(Math.random() * 50000))),
                    notes: 'Regular scheduled maintenance.',
                    performedBy: employees[Math.floor(Math.random() * employees.length)].id,
                    createdAt: admin.firestore.FieldValue.serverTimestamp()
                };
                vehicleBatch.set(mRef, mData);
            }
        }
        await vehicleBatch.commit();
        console.log("STEP 7 COMPLETE: Vehicles seeded.");


        return { success: true, message: `Reseeded: ${employees.length} Users, ${routeCount} Routes.` };
    } catch (e: any) {
        console.error("FATAL ERROR in reseedData:", e);
        throw new HttpsError('internal', `Cloud Function Error: ${e.message || String(e)}`);
    }
}

export const reseedData = onCall({
    timeoutSeconds: 540,
    memory: "1GiB",
    cors: true,
    region: "us-central1"
}, async (request) => {

    console.log("FUNCTION START: reseedData invoked via Cloud Function.");

    // --- SECURITY CHECK ---
    if (!request.auth) {
        throw new HttpsError('unauthenticated', 'The function must be called while authenticated.');
    }

    // Fetch user role from Firestore to enforce Administrator only
    const userDoc = await db.collection('users').doc(request.auth.uid).get();
    const userData = userDoc.data();

    if (!userData || userData.role !== 'ADMINISTRATOR') {
        throw new HttpsError('permission-denied', 'Only Administrators can reseed the database.');
    }

    // Call the shared logic
    const options = { ...DEFAULT_OPTIONS, ...(request.data || {}) } as SeedingOptions;
    return await reseedDatabase(options);
});
