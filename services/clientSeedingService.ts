import { db, storage } from './firebase';
import { collection, getDocs, writeBatch, doc, Timestamp, setDoc } from 'firebase/firestore';
import { ref, deleteObject, uploadBytes, getDownloadURL } from 'firebase/storage';
import { Customer, Route, DeliveryDestination, Status } from '../types';
import { addDays } from 'date-fns';

// --- Data Constants (Mirrored from seedFirestore.ts) ---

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

// Helper to mocked upload - Client Side we can't fetch external URLs easily due to CORS 
// unless we use a proxy or just use placeholders. 
// For this client version, we will just use a placeholder string as URL or a simple placeholder image blob if needed.
// To keep it simple and fast, we'll use a direct placeholder URL string.
const getMockPhotoUrl = (name: string) => {
    return `https://placehold.co/600x400/png?text=${encodeURIComponent(name)}+Verified`;
};

export const reseedData = async (onProgress: (msg: string) => void) => {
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
        // await clearCollection('config'); // Maybe keep config? Let's refresh it.

        // 2. Seed Customers
        onProgress('Seeding Customers...');
        const custBatch = writeBatch(db);
        const customerIds: string[] = [];

        // We need to keep track of IDs to use in routes
        // For client side, we generate IDs
        const seededCustomers: (Customer & { id: string })[] = [];

        for (const cust of CUSTOMERS) {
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
                name: 'Main Distribution Center',
                coordinates: { lat: 31.9566, lng: 35.9457 },
                geoLocation: 'https://maps.google.com/?q=31.9566,35.9457'
            }
        }, { merge: true });

        // 4. Seed Routes
        onProgress('Seeding Routes (Past 4 Days)...');
        // Fetch existing users to assign routes to
        const usersSnap = await getDocs(collection(db, 'users'));
        const employees = usersSnap.docs
            .map(d => d.data())
            .filter(u => u.role === 'EMPLOYEE')
            .map(u => u.id);

        if (employees.length === 0) {
            onProgress('Warning: No employees found to assign routes. Skipping route generation.');
        } else {
            const routeBatch = writeBatch(db);
            const startDate = new Date();
            startDate.setHours(0, 0, 0, 0);

            let taskCount = 0;
            let todayDateStrForCounter = '';
            let todayFinalCount = 0;

            for (let day = -3; day <= 0; day++) {
                const date = addDays(startDate, day);

                // Skip Fridays
                if (date.getDay() === 5) continue;

                const year = date.getFullYear().toString().slice(-2);
                const month = (date.getMonth() + 1).toString().padStart(2, '0');
                const dayStr = date.getDate().toString().padStart(2, '0');
                const idDatePart = `${year}${month}${dayStr}`;
                const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: '2-digit' }).replace(/ /g, '.').replace(/,/g, '');

                let dailyCount = 0;

                for (const empId of employees) {
                    dailyCount++;
                    const routeId = `${idDatePart}.${dailyCount}`;

                    if (day === 0) {
                        todayDateStrForCounter = idDatePart;
                        todayFinalCount = dailyCount;
                    }

                    // Select Random Customers
                    const shuffledCustomers = [...seededCustomers].sort(() => 0.5 - Math.random());
                    const stopCount = Math.floor(Math.random() * 6) + 3; // 3-8 stops
                    const selected = shuffledCustomers.slice(0, stopCount);

                    const destinations: DeliveryDestination[] = selected.map((c, i) => {
                        const isDone = Math.random() < 0.40; // 40% completed
                        const photos = isDone ? [getMockPhotoUrl(c.name)] : [];

                        return {
                            id: crypto.randomUUID(),
                            customerId: c.id,
                            isCompleted: isDone,
                            completedAt: isDone ? new Date() : null, // Firestore does not support undefined
                            photos: photos,
                            signature: null,
                            scannedCodes: []
                        };
                    });

                    // Determine Status
                    const completedCount = destinations.filter(d => d.isCompleted).length;
                    let status: Status = Status.PENDING;
                    if (completedCount === destinations.length) status = Status.COMPLETED;
                    // Note: 'IN_PROGRESS' is not in Status enum, defaulting to PENDING for partial completion.

                    // Get Employee Name
                    const empData = usersSnap.docs.find(d => d.id === empId)?.data();
                    let empName = empData?.name || 'Unknown';
                    const parts = empName.trim().split(/\s+/);
                    if (parts.length >= 2) {
                        empName = `${parts[0]} ${parts[parts.length - 1]}`;
                    }

                    const newRouteRef = doc(collection(db, 'routes'));
                    const newRouteData: Route = {
                        id: newRouteRef.id,
                        title: `Route #${routeId} | ${dateStr} | ${selected.length} Stops | ${empName}`,
                        description: `Daily manifest.\nRoute:\n${selected.map((c, i) => `${i + 1}. ${c.name}`).join('\n')}`,
                        assignedTo: empId,
                        dueDate: date,
                        status: status,
                        createdAt: new Date(),
                        destinations: destinations
                    };

                    routeBatch.set(newRouteRef, newRouteData);
                    taskCount++;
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
        const users = usersSnap.docs.map(d => d.data());

        for (const [index, issue] of APP_ISSUES.entries()) {
            const reporter = users[Math.floor(Math.random() * users.length)];
            if (!reporter) continue;

            const issueRef = doc(collection(db, 'app_issues'));

            const reportedAt = new Date();
            reportedAt.setDate(reportedAt.getDate() - Math.floor(Math.random() * 30));

            issueBatch.set(issueRef, {
                id: issueRef.id,
                ticketNumber: generateTicketNumber(),
                userId: reporter.id,
                userName: reporter.name,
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
