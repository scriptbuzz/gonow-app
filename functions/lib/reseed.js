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
exports.reseedData = void 0;
const https_1 = require("firebase-functions/v2/https");
const admin = __importStar(require("firebase-admin"));
const crypto = __importStar(require("crypto"));
// Initialize admin if not already
if (admin.apps.length === 0) {
    admin.initializeApp();
}
const db = admin.firestore();
const auth = admin.auth();
const DEFAULT_OPTIONS = {
    industry: 'general',
    numCustomers: 45,
    numProducts: 55,
    numEmployees: 25,
    daysBack: 10,
    routesPerEmployee: 1,
    routesToday: 3,
};
// --- DATA CONSTANTS ---
const BASE_CUSTOMERS = [
    { name: 'Al Meera', address: 'Al Mansoura Street', city: 'Doha', region: 'Al Mansoura', contactName: 'Mohammed Ali', phone1: '+97444112233', coordinates: { lat: 25.2700, lng: 51.5400 }, color: 'green' },
    { name: 'Lulu Hypermarket', address: 'D Ring Road', city: 'Doha', region: 'Old Airport', contactName: 'Suresh Kumar', phone1: '+97444667788', coordinates: { lat: 25.2635, lng: 51.5280 }, color: 'red' },
    { name: 'Family Food Centre', address: 'Al Mirqab Al Jadeed St', city: 'Doha', region: 'Al Nasr', contactName: 'Abdul Rahman', phone1: '+97444422456', coordinates: { lat: 25.2854, lng: 51.5034 }, color: 'blue' },
    { name: 'Safari Mall', address: 'Abu Hamour', city: 'Doha', region: 'Abu Hamour', contactName: 'Manager Safari', phone1: '+97444191441', coordinates: { lat: 25.2100, lng: 51.4900 }, color: 'orange' },
    { name: 'Saudia Hypermarket', address: 'Salwa Road', city: 'Doha', region: 'Al Aziziyah', contactName: 'Ali Hassan', phone1: '+97444556677', coordinates: { lat: 25.2800, lng: 51.4200 }, color: 'purple' },
    { name: 'Souq Al Baladi', address: 'Wholesale Market St', city: 'Doha', region: 'Abu Hamour', contactName: 'Baladi Fresh', phone1: '+97444998877', coordinates: { lat: 25.2200, lng: 51.5000 }, color: 'emerald' },
    { name: 'Al Meera Legtaifiya', address: 'Legtaifiya', city: 'Doha', region: 'West Bay', contactName: 'Store Manager', phone1: '+97440112233', coordinates: { lat: 25.3500, lng: 51.5200 }, color: 'teal' },
    { name: 'Mega Mart', address: 'The Centre', city: 'Doha', region: 'Salwa Road', contactName: 'Mega Manager', phone1: '+97444440000', coordinates: { lat: 25.2600, lng: 51.5000 }, color: 'indigo' },
    { name: 'Spinneys', address: 'The Pearl', city: 'Doha', region: 'Porto Arabia', contactName: 'Spinneys Manager', phone1: '+97444111222', coordinates: { lat: 25.3600, lng: 51.5500 }, color: 'rose' },
    { name: 'Lulu Express', address: 'Education City', city: 'Al Rayyan', region: 'Qatar Foundation', contactName: 'QF Branch Manager', phone1: '+97444559988', coordinates: { lat: 25.3200, lng: 51.4400 }, color: 'amber' },
    { name: 'Rawabi Hypermarket', address: 'Al Rayyan', city: 'Al Rayyan', region: 'Al Rayyan', contactName: 'Rawabi Manager', phone1: '+97444880000', coordinates: { lat: 25.2900, lng: 51.4300 }, color: 'yellow' },
    { name: 'Grand Hypermarket', address: 'Ezdan Mall', city: 'Al Wukair', region: 'Al Wukair', contactName: 'Grand Manager', phone1: '+97444778899', coordinates: { lat: 25.1700, lng: 51.5800 }, color: 'blue' }
];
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
// --- HELPER FUNCTIONS ---
function addDays(date, days) {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
}
function chunkArray(array, size) {
    const result = [];
    for (let i = 0; i < array.length; i += size) {
        result.push(array.slice(i, i + size));
    }
    return result;
}
async function ensureUser(email, role, name) {
    const password = "Felfel7elo";
    let uid = "";
    try {
        const userRecord = await auth.getUserByEmail(email);
        uid = userRecord.uid;
        if (userRecord.displayName !== name) {
            await auth.updateUser(uid, { displayName: name });
        }
    }
    catch (e) {
        if (e.code === 'auth/user-not-found') {
            const userRecord = await auth.createUser({ email, password, displayName: name, emailVerified: true });
            uid = userRecord.uid;
        }
        else {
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
        phoneNumber: `+974${Math.floor(Math.random() * 89999999) + 10000000}`,
        createdAt: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true });
    return { uid, name };
}
async function clearAllUsersExcept(adminEmail) {
    console.log(`Clearing all users except: ${adminEmail}`);
    // 1. Clear Auth Users
    let nextPageToken;
    do {
        const listUsersResult = await auth.listUsers(1000, nextPageToken);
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
async function clearCollection(collectionName) {
    console.log(`Clearing collection: ${collectionName}`);
    const snapshot = await db.collection(collectionName).get();
    if (snapshot.empty)
        return;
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
exports.reseedData = (0, https_1.onCall)({
    timeoutSeconds: 540,
    memory: "1GiB",
    cors: true,
    region: "us-central1"
}, async (request) => {
    console.log("FUNCTION START: reseedData invoked.");
    // --- SECURITY CHECK ---
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'The function must be called while authenticated.');
    }
    // Optional: Check for admin credentials if custom claims are set, 
    // or rely on the frontend to only expose this to admins.
    // For now, requiring a valid login prevents public anonymous abuse.
    const options = Object.assign(Object.assign({}, DEFAULT_OPTIONS), (request.data || {}));
    console.log("INVOCATION OPTIONS:", JSON.stringify(options));
    try {
        // --- STEP 0: CLEANUP USERS (EXCEPT ADMIN) ---
        console.log("STEP 0: Cleaning up existing users...");
        await clearAllUsersExcept('admin@thewarehouse.com');
        // --- STEP 1: AUTH & USER SYNC ---
        console.log("STEP 1: Recreating users...");
        const employees = [];
        const shuffledNames = [...REALISTIC_NAMES].sort(() => 0.5 - Math.random());
        await ensureUser('admin@thewarehouse.com', 'ADMINISTRATOR', shuffledNames[0]);
        await ensureUser('manager@thewarehouse.com', 'MANAGER', shuffledNames[1]);
        const employeeConfigs = [];
        for (let i = 1; i <= options.numEmployees; i++) {
            // Start from index 2 to avoid duplicate with Admin/Manager
            const empName = shuffledNames[(i + 1) % shuffledNames.length];
            employeeConfigs.push({ email: `employee${i}@thewarehouse.com`, role: 'EMPLOYEE', name: empName });
        }
        const chunks = chunkArray(employeeConfigs, 5);
        for (const chunk of chunks) {
            const results = await Promise.all(chunk.map(c => ensureUser(c.email, c.role, c.name)));
            employees.push(...results.map(r => ({ id: r.uid, name: r.name })));
        }
        console.log("STEP 1 COMPLETE: Users recreated.");
        // --- STEP 2: CLEAR DATA ---
        console.log("STEP 2: Clearing data collections...");
        await clearCollection('routes');
        await clearCollection('customers');
        await clearCollection('app_issues');
        await clearCollection('products');
        console.log("STEP 2 COMPLETE: Data collections cleared.");
        // --- STEP 3: CUSTOMERS ---
        console.log("STEP 3: Seeding customers...");
        const customers = [];
        let custBatch = db.batch();
        for (const c of BASE_CUSTOMERS) {
            const ref = db.collection('customers').doc();
            const data = Object.assign(Object.assign({}, c), { id: ref.id, geoLocation: `https://maps.google.com/?q=${c.coordinates.lat},${c.coordinates.lng}` });
            custBatch.set(ref, data);
            customers.push(data);
        }
        const diff = options.numCustomers - BASE_CUSTOMERS.length;
        const usedBusinessNames = new Set(BASE_CUSTOMERS.map(c => c.name));
        for (let i = 0; i < diff; i++) {
            const ref = db.collection('customers').doc();
            const lat = 25.15 + (Math.random() * 0.2);
            const lng = 51.40 + (Math.random() * 0.2);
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
                address: `Building ${Math.floor(Math.random() * 500)}, Street ${Math.floor(Math.random() * 999)}, Doha`,
                city: 'Doha',
                region: ['Al Mansoura', 'West Bay', 'Lusail', 'Al Waab', 'Abu Hamour'][Math.floor(Math.random() * 5)],
                contactName: contactName,
                phone1: `+974${Math.floor(Math.random() * 89999999) + 10000000}`,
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
        let baseProds = [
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
        }
        else if (options.industry === 'pharma') {
            baseProds = [
                { name: "Paracetamol 500mg", sku: "MED-001", price: 15.00, unit: "pack", category: 'Meds' },
                { name: "Surgical Masks", sku: "PPE-001", price: 25.00, unit: "box", category: 'PPE' },
                { name: "Hand Sanitizer 500ml", sku: "SNT-001", price: 12.00, unit: "bottle", category: 'Hygiene' },
                { name: "Vitamin C Supplements", sku: "VIT-001", price: 40.00, unit: "bottle", category: 'Supplements' }
            ];
        }
        else if (options.industry === 'construction') {
            baseProds = [
                { name: "Portland Cement 50kg", sku: "CON-001", price: 14.00, unit: "bag", category: 'Materials' },
                { name: "Steel Rebar 12mm", sku: "CON-002", price: 2200.00, unit: "ton", category: 'Metal' },
                { name: "PVC Pipe 4 inch", sku: "CON-003", price: 30.00, unit: "pcs", category: 'Plumbing' },
                { name: "Safety Helmet", sku: "PPE-002", price: 55.00, unit: "pcs", category: 'Safety' }
            ];
        }
        else if (options.industry === 'qameh') {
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
        const seededProducts = [];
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
            const productData = Object.assign(Object.assign({}, base), { id: ref.id, name: variantName, quantity: inStock ? Math.floor(Math.random() * 500) : 0, inStock: inStock, searchKey: variantName.toLowerCase(), createdAt: admin.firestore.FieldValue.serverTimestamp() });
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
            const routesLimit = (day === 0) ? options.routesToday : options.routesPerEmployee;
            for (const emp of employees) {
                for (let r = 0; r < routesLimit; r++) {
                    const ref = db.collection('routes').doc();
                    const stops = Math.floor(Math.random() * 2) + 3; // 3 to 4 stops
                    // Pick stops ONLY from the assignable pool (Bucket A & B)
                    const selectedCusts = assignablePool.sort(() => 0.5 - Math.random()).slice(0, stops);
                    const destinations = selectedCusts.map(c => {
                        let isDone = false;
                        if (deliveredIds.has(c.id)) {
                            // Bucket A: 80% completion rate for history
                            isDone = (day < 0) ? (Math.random() < 0.80) : (Math.random() < 0.2);
                        }
                        else if (failedIds.has(c.id)) {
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
                        return {
                            id: crypto.randomUUID(),
                            customerId: c.id,
                            isCompleted: isDone,
                            completedAt: isDone ? new Date().toISOString() : null,
                            photos: isDone && Math.random() < 0.5 ? [`https://placehold.co/600x400/png?text=${encodeURIComponent(c.name)}+Verified`] : [],
                            items: items,
                            isPacked: isDone || Math.random() < 0.5
                        };
                    });
                    const allDone = destinations.every(d => d.isCompleted);
                    const parts = emp.name.split(' ');
                    const shortName = `${parts[0].charAt(0)}.${parts[parts.length - 1]}`;
                    const routeId = `${dateStr}.${dailySequence++}`;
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
        if (batchOpCount > 0)
            await routeBatch.commit();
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
            issueBatch.set(ref, Object.assign(Object.assign({}, issue), { id: ref.id, reportedAt: admin.firestore.Timestamp.now() }));
        }
        await issueBatch.commit();
        console.log("STEP 6 COMPLETE: Issues seeded.");
        console.log("FUNCTION SUCCESS: Reseed complete.");
        return { success: true, message: `Reseeded: ${employees.length} Users, ${routeCount} Routes.` };
    }
    catch (e) {
        console.error("FATAL ERROR in reseedData:", e);
        throw new https_1.HttpsError('internal', `Cloud Function Error: ${e.message || String(e)}`);
    }
});
//# sourceMappingURL=reseed.js.map