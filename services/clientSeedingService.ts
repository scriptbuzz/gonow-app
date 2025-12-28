import { db, storage } from './firebase';
import { collection, getDocs, writeBatch, doc, Timestamp, setDoc, query, where } from 'firebase/firestore';
import { ref, deleteObject, uploadBytes, getDownloadURL } from 'firebase/storage';
import { Customer, Route, DeliveryDestination, Status } from '../types';
import { addDays } from 'date-fns';

// --- Data Types ---
export type Industry = 'general' | 'auto' | 'pharma' | 'construction';

export interface SeedingOptions {
    industry: Industry;
    numCustomers: number;
    numProducts: number;
    numEmployees: number;
    daysBack: number;
    routesPerEmployee: number;
    routesToday: number;
}

export const DEFAULT_SEEDING_OPTIONS: SeedingOptions = {
    industry: 'general',
    numCustomers: 45,
    numProducts: 55,
    numEmployees: 25,
    daysBack: 10,
    routesPerEmployee: 1,
    routesToday: 3,
};

// --- Data Constants ---

const BASE_CUSTOMERS = [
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
    // Expanded Customer Base (15 new customers)
    { name: 'Monoprix Pearl', address: 'The Pearl', city: 'Doha', region: 'The Pearl', contactName: 'Jean Pierre', phone1: '+97444111222', color: 'red' },
    // Carrefour entries removed due to policy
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

const INDUSTRY_DATA: Record<Industry, { customers: any[], products: any[], types: string[] }> = {
    general: {
        customers: BASE_CUSTOMERS,
        products: BASE_PRODUCTS,
        types: ['Supermarket', 'Grocery', 'Restaurant', 'Cafe', 'Boutique', 'Pharmacy', 'Bakery', 'Electronics']
    },
    auto: {
        customers: [
            { name: 'Toyota Service Center', address: 'Industrial Area St 1', city: 'Doha', region: 'Industrial Area', contactName: 'Abdullah', phone1: '+97444113301', color: 'red' },
            { name: 'Nissan Workshop', address: 'Salwa Road', city: 'Doha', region: 'Al Aziziyah', contactName: 'Khalid', phone1: '+97444113302', color: 'blue' },
            { name: 'Bridgestone Tires', address: 'Old Airport Road', city: 'Doha', region: 'Old Airport', contactName: 'Rajesh', phone1: '+97444113303', color: 'black' },
            { name: 'Bosch Service', address: 'Al Rayyan St', city: 'Al Rayyan', region: 'Al Rayyan', contactName: 'Samer', phone1: '+97444113304', color: 'yellow' },
            { name: 'Woqod Sidra', address: 'Various Locations', city: 'Doha', region: 'Multiple', contactName: 'Manager', phone1: '+97444113305', color: 'teal' }
        ],
        products: [
            { name: "Synthetic Engine Oil (5L)", sku: "AUT-001", category: "Engine", price: 145.00, unit: "bottle", inStock: true, quantity: 50 },
            { name: "Brake Pad Set (Front)", sku: "AUT-002", category: "Brakes", price: 180.00, unit: "set", inStock: true, quantity: 30 },
            { name: "Spark Plugs (Iridium)", sku: "AUT-003", category: "Ignition", price: 45.00, unit: "pcs", inStock: true, quantity: 100 },
            { name: "Oil Filter (Premium)", sku: "AUT-004", category: "Engine", price: 35.00, unit: "pcs", inStock: true, quantity: 80 },
            { name: "Car Battery (70Ah)", sku: "AUT-005", category: "Electrical", price: 380.00, unit: "pcs", inStock: true, quantity: 15 },
            { name: "Air Filter", sku: "AUT-006", category: "Engine", price: 65.00, unit: "pcs", inStock: true, quantity: 40 },
            { name: "Wiper Blades (Pair)", sku: "AUT-007", category: "Accessories", price: 90.00, unit: "set", inStock: true, quantity: 25 }
        ],
        types: ['Service Center', 'Workshop', 'Spare Parts Shop', 'Tire Center', 'Body Shop', 'Car Dealership']
    },
    pharma: {
        customers: [
            { name: 'Hamad Hospital Pharmacy', address: 'Al Sadd', city: 'Doha', region: 'Al Sadd', contactName: 'Dr. Fatima', phone1: '+97444114401', color: 'cyan' },
            { name: 'Wellcare Pharmacy', address: 'City Center Mall', city: 'Doha', region: 'West Bay', contactName: 'Dr. Ahmed', phone1: '+97444114402', color: 'green' },
            { name: 'Kulud Pharmacy', address: 'Al Markhiya', city: 'Doha', region: 'Al Markhiya', contactName: 'Dr. Sarah', phone1: '+97444114403', color: 'rose' },
            { name: 'Boots Pharmacy', address: 'Villaggio Mall', city: 'Doha', region: 'Al Waab', contactName: 'Pharmacist', phone1: '+97444114404', color: 'blue' }
        ],
        products: [
            { name: "Paracetamol (500mg)", sku: "PHA-001", category: "Pain Relief", price: 12.00, unit: "box", inStock: true, quantity: 500 },
            { name: "Amoxicillin (250mg)", sku: "PHA-002", category: "Antibiotics", price: 45.00, unit: "box", inStock: true, quantity: 200 },
            { name: "Vitamin C (1000mg)", sku: "PHA-003", category: "Supplements", price: 35.00, unit: "bottle", inStock: true, quantity: 150 },
            { name: "Insulin Pen (Rapid)", sku: "PHA-004", category: "Diabetes", price: 120.00, unit: "pcs", inStock: true, quantity: 40 },
            { name: "Gauze Bandage (Roll)", sku: "PHA-005", category: "First Aid", price: 5.50, unit: "roll", inStock: true, quantity: 300 },
            { name: "N95 Mask (Pack 10)", sku: "PHA-006", category: "PPE", price: 85.00, unit: "pack", inStock: true, quantity: 100 },
            { name: "Hand Sanitizer (500ml)", sku: "PHA-007", category: "Hygiene", price: 25.00, unit: "bottle", inStock: true, quantity: 200 }
        ],
        types: ['Hospital Pharmacy', 'Retail Pharmacy', 'Medical Clinic', 'Health Center', 'Lab Facility']
    },
    construction: {
        customers: [
            { name: 'Qatrun Construction', address: 'Lusail City', city: 'Lusail', region: 'Lusail', contactName: 'Eng. Hassan', phone1: '+97444115501', color: 'orange' },
            { name: 'Al Jaber Engineering', address: 'Abu Hamour', city: 'Doha', region: 'Abu Hamour', contactName: 'Eng. Rajesh', phone1: '+97444115502', color: 'yellow' },
            { name: 'Midmac Contracting', address: 'Al Rayyan', city: 'Doha', region: 'Al Rayyan', contactName: 'Project Mgr', phone1: '+97444115503', color: 'slate' },
            { name: 'UrbaCon Trading', address: 'The Pearl', city: 'Doha', region: 'The Pearl', contactName: 'Site Mgr', phone1: '+97444115504', color: 'amber' }
        ],
        products: [
            { name: "Portland Cement (50kg)", sku: "CON-001", category: "Binding", price: 14.50, unit: "bag", inStock: true, quantity: 1000 },
            { name: "Steel Rebar (12mm)", sku: "CON-002", category: "Structural", price: 2800.00, unit: "ton", inStock: true, quantity: 50 },
            { name: "Plywood Sheet (18mm)", sku: "CON-003", category: "Wood", price: 120.00, unit: "sheet", inStock: true, quantity: 200 },
            { name: "Concrete Bricks (Standard)", sku: "CON-004", category: "Masonry", price: 250.00, unit: "per 100", inStock: true, quantity: 5000 },
            { name: "Ceramic Tiles (Box)", sku: "CON-005", category: "Finishing", price: 65.00, unit: "box", inStock: true, quantity: 300 },
            { name: "PVC Pipe (4m)", sku: "CON-006", category: "Plumbing", price: 45.00, unit: "pcs", inStock: true, quantity: 150 },
            { name: "Paint Bucket (18L White)", sku: "CON-007", category: "Finishing", price: 320.00, unit: "bucket", inStock: true, quantity: 80 }
        ],
        types: ['Construction Site', 'Contracting Office', 'Building Material Store', 'Civil Engineering Yard']
    }
};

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

// --- Helper Functions ---

const clearCollection = async (collectionName: string) => {
    const colRef = collection(db, collectionName);
    const snapshot = await getDocs(colRef);

    // Firestore Batch Limit is 500
    const BATCH_SIZE = 450;
    const batches = [];
    let currentBatch = writeBatch(db);
    let count = 0;

    for (const doc of snapshot.docs) {
        currentBatch.delete(doc.ref);
        count++;

        if (count % BATCH_SIZE === 0) {
            batches.push(currentBatch.commit());
            currentBatch = writeBatch(db);
        }
    }

    if (count % BATCH_SIZE !== 0) {
        batches.push(currentBatch.commit());
    }

    if (batches.length > 0) {
        await Promise.all(batches);
    }
    return count;
};

// Generate Ticket Number
function generateTicketNumber() {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `TKT-${timestamp}${random}`;
}

// Mock Photo URL Helper
const getMockPhotoUrl = (name: string) => {
    return `https://placehold.co/600x400/png?text=${encodeURIComponent(name)}+Verified`;
};

// --- Customer Generator ---

function generateAllCustomers(totalTarget: number, industry: Industry = 'general'): any[] {
    const data = INDUSTRY_DATA[industry] || INDUSTRY_DATA.general;
    const customers = [...data.customers];

    // Calculate how many more we need
    const stillNeeded = Math.max(0, totalTarget - customers.length);

    // PROGRAMMATICALLY ADD CUSTOMERS TO REACH TARGET
    const MORE_CUSTOMER_TYPES = data.types;
    const MORE_REGIONS = ['West Bay', 'The Pearl', 'Lusail', 'Al Sadd', 'Bin Mahmoud', 'Madinat Khalifa', 'Al Rayyan', 'Umm Salal'];
    const COLORS = ['slate', 'red', 'orange', 'amber', 'yellow', 'lime', 'green', 'emerald', 'teal', 'cyan', 'sky', 'blue', 'indigo', 'violet', 'purple', 'fuchsia', 'pink', 'rose'];

    for (let i = 1; i <= stillNeeded; i++) {
        const type = MORE_CUSTOMER_TYPES[Math.floor(Math.random() * MORE_CUSTOMER_TYPES.length)];
        const region = MORE_REGIONS[Math.floor(Math.random() * MORE_REGIONS.length)];
        const color = COLORS[Math.floor(Math.random() * COLORS.length)];

        // Random roughly around Doha
        const lat = 25.15 + (Math.random() * 0.2);
        const lng = 51.40 + (Math.random() * 0.2);

        customers.push({
            name: `${type} ${Math.floor(Math.random() * 900) + 100} - ${region}`,
            address: `Street ${Math.floor(Math.random() * 100)}, Bldg ${Math.floor(Math.random() * 50)}`,
            city: 'Doha',
            region: region,
            contactName: `Manager ${i}`,
            phone1: `+974${Math.floor(Math.random() * 89999999) + 10000000}`,
            geoLocation: `https://maps.google.com/?q=${lat.toFixed(4)},${lng.toFixed(4)}`,
            coordinates: { lat, lng },
            color: color
        });
    }
    return customers;
}

export const reseedData = async (
    onProgress: (msg: string) => void,
    options: SeedingOptions = DEFAULT_SEEDING_OPTIONS
) => {
    try {
        onProgress('Starting Data Reseed...');

        // 1. Clear Routes, Customers, Issues
        onProgress('Clearing Routes...');
        await clearCollection('routes');
        onProgress('Clearing Customers...');
        await clearCollection('customers');
        onProgress('Clearing Issues...');
        await clearCollection('app_issues');
        onProgress('Clearing Config...');
        // await clearCollection('config'); // Preserve config if needed
        onProgress('Clearing Products...');
        await clearCollection('products');
        onProgress('Clearing Mock Employees...');
        // We only clear players with role EMPLOYEE to avoid locking out the admin/manager
        const usersRef = collection(db, 'users');
        const employeesSnap = await getDocs(query(usersRef, where('role', '==', 'EMPLOYEE')));
        const userBatch = writeBatch(db);
        employeesSnap.docs.forEach(d => userBatch.delete(d.ref));
        await userBatch.commit();

        // 2. Seed Customers
        const allCustomers = generateAllCustomers(options.numCustomers, options.industry);
        onProgress(`Seeding ${allCustomers.length} Customers...`);
        const custBatch = writeBatch(db);

        // We need to keep track of seeded customers with their new IDs for route generation
        const seededCustomers: (Customer & { id: string })[] = [];

        for (const cust of allCustomers) {
            const ref = doc(collection(db, 'customers'));
            const custId = ref.id;
            const customerData = { ...cust, id: custId };
            custBatch.set(ref, customerData);
            seededCustomers.push(customerData);
        }
        await custBatch.commit();

        // 3. Seed Delivery Config
        onProgress('Seeding Configuration...');
        await setDoc(doc(db, 'config', 'settings'), {
            warehouseLocation: {
                name: 'Doha Industrial Area Warehouse',
                coordinates: { lat: 25.1670, lng: 51.4390 },
                geoLocation: 'https://maps.google.com/?q=25.1670,51.4390'
            }
        }, { merge: true });

        // 3.5 Seed Products with Variations
        onProgress(`Seeding Products (${options.industry})...`);
        const prodBatch = writeBatch(db);
        const seededProducts: any[] = [];

        // Generate expanded products list (Base + Variations)
        const data = INDUSTRY_DATA[options.industry] || INDUSTRY_DATA.general;
        const baseProducts = data.products;
        const generatedProducts = [...baseProducts];

        const ADJECTIVES = ['Super', 'Economy', 'Bulk', 'Mini', 'XL', 'Premium', 'Basic', 'Ultra', 'Recycled', 'Smart'];
        const additionalProductCount = Math.max(0, options.numProducts - baseProducts.length);

        for (let i = 0; i < additionalProductCount; i++) {
            const base = baseProducts[Math.floor(Math.random() * baseProducts.length)];
            const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
            generatedProducts.push({
                ...base,
                name: `${adj} ${base.name}`,
                price: Number((base.price * (0.8 + Math.random() * 0.5)).toFixed(2)),
                sku: `${base.sku}-${Math.floor(Math.random() * 1000)}`,
                quantity: Math.floor(Math.random() * 500)
            });
        }

        for (const prod of generatedProducts) {
            const ref = doc(collection(db, 'products'));
            const quantity = prod.quantity !== undefined ? prod.quantity : 0;
            const pData = {
                ...prod,
                id: ref.id,
                quantity: quantity,
                inStock: quantity > 0,
                searchKey: prod.name.toLowerCase(),
                createdAt: Timestamp.now()
            };
            seededProducts.push(pData);
            prodBatch.set(ref, pData);
        }
        await prodBatch.commit();

        // 3.7 Seed Employees (Firestore Profiles Only)
        onProgress(`Seeding ${options.numEmployees} Employee Profiles...`);
        const empBatch = writeBatch(db);
        const seededEmployeeIds: string[] = [];
        for (let i = 1; i <= options.numEmployees; i++) {
            const empId = `mock-emp-${i}`;
            const empData = {
                id: empId,
                uid: empId,
                name: `Employee ${i}`,
                email: `employee${i}@thewarehouse.com`,
                role: 'EMPLOYEE',
                phoneNumber: `+974${Math.floor(Math.random() * 89999999) + 10000000}`,
                createdAt: Timestamp.now()
            };
            empBatch.set(doc(db, 'users', empId), empData);
            seededEmployeeIds.push(empId);
        }
        await empBatch.commit();

        // 4. Seed Routes
        onProgress(`Seeding Routes (Past ${options.daysBack} Days)...`);

        // Use the newly seeded employees
        const employees = seededEmployeeIds;

        if (employees.length === 0) {
            onProgress('Warning: No employees found. Skipping route generation.');
        } else {
            const routeBatch = writeBatch(db);
            const startDate = new Date();
            startDate.setHours(0, 0, 0, 0);

            let taskCount = 0;
            let todayDateStrForCounter = '';
            let todayFinalCount = 0;
            const customerQueue: (Customer & { id: string })[] = [];

            // Generate for specified history
            for (let day = -options.daysBack; day <= 0; day++) {
                const date = addDays(startDate, day);

                // Skip Fridays
                if (date.getDay() === 5) continue;

                const year = date.getFullYear().toString().slice(-2);
                const month = (date.getMonth() + 1).toString().padStart(2, '0');
                const dayStr = date.getDate().toString().padStart(2, '0');
                const idDatePart = `${year}${month}${dayStr}`;
                const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: '2-digit' }).replace(/ /g, '.').replace(/,/g, '');

                let dailyCount = 0;

                // Routes per employee: Default from options, but special for today (Day 0)
                const routesPerEmployee = (day === 0) ? options.routesToday : options.routesPerEmployee;

                for (const empId of employees) {
                    for (let rIndex = 0; rIndex < routesPerEmployee; rIndex++) {
                        dailyCount++;
                        const routeId = `${idDatePart}.${dailyCount}`;

                        if (day === 0 && rIndex === routesPerEmployee - 1) {
                            todayDateStrForCounter = idDatePart;
                            todayFinalCount = dailyCount;
                        }

                        // Select Customers using a Round-Robin approach to ensure full coverage
                        const selected: (Customer & { id: string })[] = [];
                        const stopCount = Math.floor(Math.random() * 4) + 4; // 4-7 stops for consistency

                        for (let s = 0; s < stopCount; s++) {
                            if (customerQueue.length === 0) {
                                // Refill and reshuffle
                                customerQueue.push(...[...seededCustomers].sort(() => 0.5 - Math.random()));
                            }
                            const nextCust = customerQueue.shift();
                            if (nextCust && !selected.find(c => c.id === nextCust.id)) {
                                selected.push(nextCust);
                            }
                        }

                        const priorities = ['Low', 'Medium', 'High'] as const;
                        const priority = priorities[Math.floor(Math.random() * priorities.length)];

                        const destinations: DeliveryDestination[] = selected.map((c, i) => {
                            // 5% chance to have 'photos' / completed logic per stop?
                            // Script says: "5% chance to attach image... ELSE pending"
                            // But also: "Route Status: If all destinations completed -> COMPLETED"
                            // Let's mimic the script logic:
                            const shouldAttachImage = Math.random() < 0.05;

                            const isHistoric = day < 0;
                            const isDone = isHistoric ? (Math.random() < 0.95) : (Math.random() < 0.2); // 95% done in past, 20% done today
                            const photos = (isDone && Math.random() < 0.5) ? [getMockPhotoUrl(c.name)] : [];

                            const completionTime = new Date(date);
                            completionTime.setHours(8 + Math.floor(Math.random() * 9)); // 8:00 AM - 5:00 PM

                            // Add Items
                            const items = [];
                            const numItems = Math.floor(Math.random() * 3) + 1;
                            const shuffledProds = [...seededProducts].sort(() => 0.5 - Math.random());

                            for (let k = 0; k < numItems; k++) {
                                const p = shuffledProds[k];
                                if (p) {
                                    items.push({
                                        productId: p.id,
                                        name: p.name,
                                        quantity: Math.floor(Math.random() * 5) + 1,
                                        unit: p.unit,
                                        isVerified: isDone
                                    });
                                }
                            }

                            return {
                                id: crypto.randomUUID(),
                                customerId: c.id,
                                isCompleted: isDone,
                                completedAt: isDone ? completionTime : null,
                                photos: photos,
                                signature: null,
                                scannedCodes: [],
                                items: items
                            };
                        });

                        // Determine Status
                        const completedCount = destinations.filter(d => d.isCompleted).length;
                        let status: Status = Status.PENDING;
                        if (completedCount === destinations.length) status = Status.COMPLETED;
                        else if (completedCount > 0) status = Status.PENDING; // Client doesn't have IN_PROGRESS enum yet?

                        // Get Employee Name
                        let empName = `Employee ${empId.split('-').pop()}`;

                        const newRouteRef = doc(collection(db, 'routes'));

                        const newRouteData: Route = {
                            id: newRouteRef.id,
                            title: `Route #${routeId} | ${dateStr} | ${selected.length} Stops | ${empName}`,
                            description: `Daily manifest.\nRoute:\n${selected.map((c, i) => `${i + 1}. ${c.name}`).join('\n')}`,
                            assignedTo: empId,
                            dueDate: date,
                            status: status,
                            priority: priority,
                            createdAt: new Date(),
                            createdBy: 'system',
                            destinations: destinations
                        };

                        routeBatch.set(newRouteRef, newRouteData);
                        taskCount++;
                    }
                }
            }
            await routeBatch.commit();
            onProgress(`Seeded ${taskCount} routes.`);

            if (todayDateStrForCounter) {
                await setDoc(doc(db, 'config', 'counters'), {
                    lastDateStr: todayDateStrForCounter,
                    dailyCount: todayFinalCount
                }, { merge: true });
            }
        }

        // 5. Seed Issues
        onProgress('Seeding App Issues...');
        const issueBatch = writeBatch(db);

        for (const [index, issue] of APP_ISSUES.entries()) {
            const reporterId = seededEmployeeIds[Math.floor(Math.random() * seededEmployeeIds.length)] || 'system';

            const issueRef = doc(collection(db, 'app_issues'));
            const reportedAt = new Date();
            reportedAt.setDate(reportedAt.getDate() - Math.floor(Math.random() * 30));

            issueBatch.set(issueRef, {
                id: issueRef.id,
                ticketNumber: generateTicketNumber(),
                userId: reporterId,
                userName: `Employee ${reporterId.split('-').pop()}`,
                reportedAt: reportedAt,
                issueDescription: issue.description,
                severity: issue.severity,
                status: issue.status,
                developerComment: issue.developerComment || null
            });
        }
        await issueBatch.commit();

        onProgress('Reseed Complete!');
        return { success: true };

    } catch (error) {
        console.error("Reseed Error:", error);
        throw error;
    }
};
