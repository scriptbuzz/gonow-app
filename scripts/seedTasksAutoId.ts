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
        credential: admin.credential.cert(serviceAccount)
    });
}

const db = admin.firestore();

// --- Data ---

const CATEGORIES = [
    {
        name: 'Miles',
        address: 'Mecca Street',
        city: 'Amman',
        region: 'West Amman',
        contactName: 'Fadi Jaber',
        phone1: '+96265510001',
        phone2: '+962795551001',
        geoLocation: 'https://maps.google.com/?q=31.9632,35.9304',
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
        color: 'emerald'
    },
    {
        name: 'Centro',
        address: 'Abdoun Circle',
        city: 'Amman',
        region: 'Abdoun',
        contactName: 'Layla Naber',
        phone1: '+96265920007',
        geoLocation: 'https://maps.google.com/?q=31.9480,35.8880',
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
        color: 'indigo'
    },
];

const EMPLOYEES = ['user2', 'user3']; // Bob and Charlie

function addDays(date: Date, days: number): Date {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
}

async function seed() {
    console.log('Deleting existing categories and tasks...');

    // Delete existing categories (c1-c8)
    const catSnapshot = await db.collection('categories').get();
    const deleteBatch = db.batch();
    catSnapshot.docs.forEach((doc) => {
        deleteBatch.delete(doc.ref);
    });

    // Delete existing tasks
    const taskSnapshot = await db.collection('todos').get();
    taskSnapshot.docs.forEach((doc) => {
        deleteBatch.delete(doc.ref);
    });

    await deleteBatch.commit();
    console.log('Old data deleted.');

    console.log('Seeding Categories with Auto-IDs...');
    const batch = db.batch();
    const createdCategories: any[] = [];

    for (const cat of CATEGORIES) {
        const ref = db.collection('categories').doc(); // Auto-ID
        const categoryWithId = { ...cat, id: ref.id };
        batch.set(ref, categoryWithId);
        createdCategories.push(categoryWithId);
    }

    await batch.commit();
    console.log('Categories seeded.');

    console.log('Seeding Tasks with Auto-IDs...');
    const taskBatch = db.batch();
    const startDate = new Date();
    startDate.setHours(0, 0, 0, 0);

    let taskCount = 0;

    for (const empId of EMPLOYEES) {
        // Generate for next 7 days
        for (let day = 0; day < 7; day++) {
            const date = addDays(startDate, day);
            const routeId = Math.floor(Math.random() * 10000) + 1000;

            // Select 3 to 5 unique customers for this route
            const shuffledCustomers = [...createdCategories].sort(() => 0.5 - Math.random());
            const selectedCustomers = shuffledCustomers.slice(0, Math.floor(Math.random() * 3) + 3);

            // Create destinations
            const destinations = selectedCustomers.map(customer => ({
                id: Math.random().toString(36).substr(2, 9), // Destination sub-IDs can remain random or be UUIDs
                customerId: customer.id,
                isCompleted: day === 0 ? Math.random() > 0.6 : false
            }));

            let status = 'PENDING';
            if (day === 0) {
                const completedCount = destinations.filter(d => d.isCompleted).length;
                if (completedCount === destinations.length) status = 'COMPLETED';
            } else if (day < 0) {
                status = 'COMPLETED';
            }

            const taskRef = db.collection('todos').doc(); // Auto-ID

            taskBatch.set(taskRef, {
                id: taskRef.id,
                title: `Route #${routeId} - ${selectedCustomers.length} Stops`,
                description: `Daily delivery manifest for ${date.toDateString()}.\n\nAssigned Route:\n${selectedCustomers.map((c: any, i: number) => `${i + 1}. ${c.name} (${c.address})`).join('\n')}`,
                assigneeId: empId,
                dueDate: admin.firestore.Timestamp.fromDate(date),
                status: status,
                createdAt: admin.firestore.Timestamp.now(),
                destinations: destinations
            });
            taskCount++;
        }
    }

    await taskBatch.commit();
    console.log(`Seeded ${taskCount} tasks.`);
    process.exit(0);
}

seed();
