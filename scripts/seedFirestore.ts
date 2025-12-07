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

const usersToSeed = [
    {
        uid: 'admin-user-uid', // Placeholder, will be resolved by email if exists
        email: 'admin@yourcompany.com',
        name: 'System Administrator',
        password: 'Antigravity=6',
        phoneNumber: '',
        role: 'ADMINISTRATOR'
    },
    {
        uid: 'Spbqz0eg4vcJykVXUZPDZr61j2B2',
        email: 'manager@yourcompany.com',
        name: 'Test Manager',
        password: 'password123',
        phoneNumber: '',
        role: 'MANAGER'
    },
    {
        uid: 'dsyl5VCyGTUUQ3iIG83TxqbNI5u2',
        email: 'saleem@yourcompany.com',
        name: 'Saleem Nimer',
        password: 'password123',
        phoneNumber: '',
        role: 'MANAGER'
    },
    {
        uid: 'evIJc99NmUW21aYeJVqUAs30w4p1',
        email: 'khalil@yourcompany.com',
        name: 'Khalil Adel',
        password: 'password123',
        phoneNumber: '',
        role: 'EMPLOYEE'
    },
    {
        uid: 'sNp7YCz139d28SDJsfnm2Di8Zvm1',
        email: 'huda@yourcompany.com',
        name: 'Huda Abed',
        password: 'password123',
        phoneNumber: '',
        role: 'EMPLOYEE'
    },
    {
        uid: 'seeded-employee-uid',
        email: 'employee@yourcompany.com',
        name: 'Employee',
        password: 'password123',
        phoneNumber: '+15550001234',
        role: 'EMPLOYEE'
    }
];

const CATEGORIES = [
    {
        name: 'Miles Supermarket',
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
        name: 'Centro Stores',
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
    {
        name: 'Carrefour',
        address: 'City Mall',
        city: 'Amman',
        region: 'Dabouq',
        contactName: 'Mall Manager',
        phone1: '+96265800009',
        geoLocation: 'https://maps.google.com/?q=31.9800,35.8400',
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
        color: 'teal'
    }
];

const EMPLOYEES = [
    'evIJc99NmUW21aYeJVqUAs30w4p1', // Khalil (Employee)
    'sNp7YCz139d28SDJsfnm2Di8Zvm1', // Huda (Employee)
    'seeded-employee-uid',          // John (New Employee)
    'a7XMhYsFlFY8p5Ndj1ayiNEyg4r2', // Rabee (Manager)
    'dsyl5VCyGTUUQ3iIG83TxqbNI5u2', // Saleem (Manager)
    'hCq6Abs7n2WLJcOmuJpEMpHOMyt2', // Lama (Manager)
    'Spbqz0eg4vcJykVXUZPDZr61j2B2'  // Test Manager
];

const APP_ISSUES = [
    {
        description: "App crashes when trying to upload a photo of the delivery.",
        severity: "HIGH",
        status: "PENDING",
        userId: "evIJc99NmUW21aYeJVqUAs30w4p1", // Khalil
        userName: "Khalil Adel"
    },
    {
        description: "Map pin is slightly off for Rex Bakery location.",
        severity: "LOW",
        status: "CLOSED",
        userId: "sNp7YCz139d28SDJsfnm2Di8Zvm1", // Huda
        userName: "Huda Abed",
        developerComment: "Fixed coordinates in the database."
    },
    {
        description: "Cannot change language to Arabic on the login screen.",
        severity: "MEDIUM",
        status: "PENDING",
        userId: "a7XMhYsFlFY8p5Ndj1ayiNEyg4r2", // Rabee
        userName: "Rabee Zureikat"
    },
    {
        description: "Battery drain is very high when using GPS tracking.",
        severity: "MEDIUM",
        status: "PENDING",
        userId: "evIJc99NmUW21aYeJVqUAs30w4p1", // Khalil
        userName: "Khalil Adel"
    },
    {
        description: "Sync failed when internet connection was weak.",
        severity: "HIGH",
        status: "CLOSED",
        userId: "sNp7YCz139d28SDJsfnm2Di8Zvm1", // Huda
        userName: "Huda Abed",
        developerComment: "Implemented offline persistence."
    },
    {
        description: "Font size is too small on my tablet.",
        severity: "LOW",
        status: "PENDING",
        userId: "dsyl5VCyGTUUQ3iIG83TxqbNI5u2", // Saleem
        userName: "Saleem Nimer"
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
    console.log('🚀  STARTING DATABASE SEEDING');
    console.log('=============================================\n');

    // ----------------------------------------------------------------
    // 0. CLEAR EXISTING DATA
    // ----------------------------------------------------------------
    console.log('🧹  Clearing existing data...');
    console.log('---------------------------------------------');

    const collectionsToClear = ['users', 'categories', 'todos', 'app_issues'];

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

    // ----------------------------------------------------------------
    // 1. SEED USERS
    // ----------------------------------------------------------------
    console.log('👤  Seeding Users...');
    console.log('---------------------------------------------');

    for (const user of usersToSeed) {
        let finalUid = user.uid;

        // 1. Create or Update Auth User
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
            if (error.code === 'auth/email-already-exists') {
                try {
                    const existingUser = await admin.auth().getUserByEmail(user.email);
                    finalUid = existingUser.uid;
                    await admin.auth().updateUser(finalUid, {
                        email: user.email,
                        password: user.password,
                        displayName: user.name,
                        disabled: false
                    });
                    console.log(`   ✅ Updated Auth user: ${user.email} (UID: ${finalUid})`);
                } catch (updateError) {
                    console.error(`   ❌ Error updating Auth user ${user.email}:`, updateError);
                }
            } else if (error.code === 'auth/uid-already-exists') {
                try {
                    await admin.auth().updateUser(user.uid, {
                        email: user.email,
                        password: user.password,
                        displayName: user.name,
                        disabled: false
                    });
                    console.log(`   ✅ Updated Auth user: ${user.email}`);
                } catch (updateError) {
                    console.error(`   ❌ Error updating Auth user ${user.email}:`, updateError);
                }
            } else {
                console.error(`   ❌ Error creating Auth user ${user.email}:`, error);
            }
        }

        // 2. Sync to Firestore
        try {
            await db.collection('users').doc(finalUid).set({
                id: finalUid,
                name: user.name,
                email: user.email,
                phoneNumber: user.phoneNumber,
                role: user.role,
                createdAt: admin.firestore.FieldValue.serverTimestamp()
            }, { merge: true });
            console.log(`   ✅ Synced Firestore profile: ${user.email} (${user.role})`);
        } catch (error) {
            console.error(`   ❌ Error syncing Firestore profile ${user.email}:`, error);
        }
    }
    console.log('   ✨ Users seeding complete.\n');

    // ----------------------------------------------------------------
    // 2. SEED CATEGORIES (CUSTOMERS)
    // ----------------------------------------------------------------
    console.log('🏢  Seeding Categories (Customers)...');
    console.log('---------------------------------------------');

    // Fetch existing categories to prevent duplicates
    const existingCatsSnapshot = await db.collection('categories').get();
    const existingCatsMap = new Map();
    existingCatsSnapshot.forEach(doc => {
        const data = doc.data();
        if (data.name) existingCatsMap.set(data.name, doc.id);
    });

    const batch = db.batch();

    for (const cat of CATEGORIES) {
        let catId = existingCatsMap.get(cat.name);
        let ref;

        if (catId) {
            ref = db.collection('categories').doc(catId);
        } else {
            ref = db.collection('categories').doc();
            catId = ref.id;
        }

        // Assign ID to category object for later use in tasks
        (cat as any).id = catId;

        batch.set(ref, { ...cat, id: catId }, { merge: true });
        console.log(`   🔹 Prepared category: ${cat.name} (${catId})`);
    }

    await batch.commit();
    console.log('   ✨ Categories seeding complete.\n');

    // ----------------------------------------------------------------
    // 3. SEED TASKS (TODOS)
    // ----------------------------------------------------------------
    console.log('📋  Seeding Tasks (Routes)...');
    console.log('---------------------------------------------');

    const taskBatch = db.batch();
    const startDate = new Date();
    startDate.setHours(0, 0, 0, 0);

    let taskCount = 0;

    for (const empId of EMPLOYEES) {
        // Generate for Past 7 days and Future 14 days
        for (let day = -7; day < 14; day++) {
            // Skip some days randomly (simulating days off), except for today (0)
            if (day !== 0 && Math.random() > 0.8) continue;

            const date = addDays(startDate, day);
            const routeId = Math.floor(Math.random() * 10000) + 1000;

            // Select 3 to 8 unique customers for this route
            const shuffledCustomers = [...CATEGORIES].sort(() => 0.5 - Math.random());
            const stopCount = Math.floor(Math.random() * 6) + 3; // 3 to 8 stops
            const selectedCustomers = shuffledCustomers.slice(0, stopCount);

            // Determine Status & Completion based on date
            let status = 'PENDING';
            let destinations = [];

            if (day < 0) {
                // Past tasks: Mostly completed, some missed/pending (overdue)
                const isMissed = Math.random() > 0.9; // 10% chance of missed task
                status = isMissed ? 'PENDING' : 'COMPLETED';

                destinations = selectedCustomers.map(customer => ({
                    id: Math.random().toString(36).substr(2, 9),
                    customerId: (customer as any).id,
                    isCompleted: !isMissed // All done if task is complete, none if missed
                }));
            } else if (day === 0) {
                // Today: In progress
                const progress = Math.random();
                status = progress > 0.7 ? 'COMPLETED' : 'PENDING'; // 30% chance done already

                destinations = selectedCustomers.map(customer => ({
                    id: Math.random().toString(36).substr(2, 9),
                    customerId: (customer as any).id,
                    isCompleted: status === 'COMPLETED' ? true : (Math.random() > 0.5) // Random stops done
                }));
            } else {
                // Future: All pending
                status = 'PENDING';
                destinations = selectedCustomers.map(customer => ({
                    id: Math.random().toString(36).substr(2, 9),
                    customerId: (customer as any).id,
                    isCompleted: false
                }));
            }

            // Priority
            const priorities = ['Low', 'Medium', 'High'];
            const priority = priorities[Math.floor(Math.random() * priorities.length)];

            const taskId = `task-${empId}-${day}`;
            const taskRef = db.collection('todos').doc(taskId);

            taskBatch.set(taskRef, {
                id: taskId,
                title: `Route #${routeId} - ${selectedCustomers.length} Stops`,
                description: `Daily delivery manifest for ${date.toDateString()}.\n\nAssigned Route:\n${selectedCustomers.map((c, i) => `${i + 1}. ${c.name} (${c.address})`).join('\n')}`,
                assigneeId: empId,
                dueDate: admin.firestore.Timestamp.fromDate(date),
                status: status,
                priority: priority,
                createdAt: admin.firestore.Timestamp.now(),
                destinations: destinations
            });
            taskCount++;
        }
    }

    await taskBatch.commit();
    console.log(`   ✨ Seeded ${taskCount} tasks for ${EMPLOYEES.length} employees (14 days).\n`);

    // ----------------------------------------------------------------
    // 4. SEED APP ISSUES
    // ----------------------------------------------------------------
    console.log('🐛  Seeding App Issues...');
    console.log('---------------------------------------------');

    const issueBatch = db.batch();

    for (const [index, issue] of APP_ISSUES.entries()) {
        const issueId = `issue-seed-${index}`;
        const issueRef = db.collection('app_issues').doc(issueId);

        // Randomize reported time within last 30 days
        const reportedAt = new Date();
        reportedAt.setDate(reportedAt.getDate() - Math.floor(Math.random() * 30));

        issueBatch.set(issueRef, {
            id: issueId,
            ticketNumber: generateTicketNumber(),
            userId: issue.userId,
            userName: issue.userName,
            reportedAt: admin.firestore.Timestamp.fromDate(reportedAt),
            issueDescription: issue.description,
            severity: issue.severity,
            status: issue.status,
            developerComment: issue.developerComment || null
        });
        console.log(`   🔸 Prepared issue: ${issue.description.substring(0, 40)}...`);
    }

    await issueBatch.commit();
    console.log(`   ✨ Seeded ${APP_ISSUES.length} app issues.`);

    console.log('\n=============================================');
    console.log('🎉  SEEDING COMPLETE');
    console.log('=============================================\n');
    process.exit(0);
}

seedFirestore();
