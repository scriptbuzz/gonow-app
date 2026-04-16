import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getFirestore, FieldValue, Timestamp } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import * as fs from 'fs';
import * as path from 'path';

// 1. Initialize Firebase Admin
const serviceAccountPath = path.resolve(process.cwd(), 'service-account.json');

if (!fs.existsSync(serviceAccountPath)) {
    console.error('Service account file not found at:', serviceAccountPath);
    console.error('Please ensure you have a valid service-account.json in the root directory.');
    process.exit(1);
}

const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));

if (!getApps().length) {
    initializeApp({
        credential: cert(serviceAccount)
    });
}

const db = getFirestore();
const auth = getAuth();

const REALISTIC_NAMES = [
    'Khalid Al-Thani', 'Mohammed Al-Kaabi', 'Ahmed Al-Kuwari', 'Jassim Al-Sulaiti',
    'Abdullah Al-Marri', 'Fahad Al-Hajri', 'Nasser Al-Attiyah', 'Omar Al-Jaber',
    'Saeed Al-Naimi', 'Hassan Al-Sada', 'Yousef Al-Emadi', 'Ali Al-Ansari',
    'Ibrahim Al-Binali', 'Hamad Al-Mannai', 'Saleh Al-Yafei', 'Rashid Al-Dosari',
    'Ghanim Al-Muftah', 'Abdulrahman Al-Thani', 'Saud Al-Mohannadi', 'Mubarak Al-Khater',
    'Tariq Al-Ali', 'Salem Al-Hajri', 'Faisal Al-Kuwari', 'Majid Al-Naimi', 'Sultan Al-Abdullah'
];

interface UserConfig {
    email: string;
    role: 'ADMINISTRATOR' | 'MANAGER' | 'EMPLOYEE';
    name: string;
    password?: string;
}

const BASE_PASSWORD = process.env.SEED_USER_PASSWORD;

if (!BASE_PASSWORD) {
    console.error('❌ SEED_USER_PASSWORD environment variable is not set.');
    console.error('Please add it to your .env file or export it before running the seed script.');
    process.exit(1);
}

async function ensureUser(config: UserConfig) {
    const { email, role, name, password = BASE_PASSWORD } = config;

    try {
        let uid: string;

        // 1. Check/Create Auth User
        try {
            const userRecord = await auth.getUserByEmail(email);
            uid = userRecord.uid;
            // Optional: Update display name if needed
            if (userRecord.displayName !== name) {
                await auth.updateUser(uid, { displayName: name });
            }
            // console.log(`   - Auth User exists: ${email} (${uid})`);
        } catch (e: any) {
            if (e.code === 'auth/user-not-found') {
                const userRecord = await auth.createUser({
                    email,
                    password,
                    displayName: name,
                    emailVerified: true
                });
                uid = userRecord.uid;
                console.log(`   + Created Auth User: ${email}`);
            } else {
                throw e;
            }
        }

        // 2. Sync to Firestore (Mandatory Step)
        const userRef = db.collection('users').doc(uid);
        const docSnap = await userRef.get();

        if (!docSnap.exists || docSnap.data()?.role !== role || docSnap.data()?.name !== name) {
            await userRef.set({
                id: uid,
                uid: uid,
                name: name,
                email: email,
                role: role,
                phoneNumber: `+974${Math.floor(Math.random() * 89999999) + 10000000}`,
                createdAt: FieldValue.serverTimestamp()
            }, { merge: true });
            console.log(`   > Synced Firestore Profile: ${email} [${role}]`);
        }

        return uid;

    } catch (error) {
        console.error(`Error processing ${email}:`, error);
        return null;
    }
}

async function seedUsers() {
    console.log('\n=============================================');
    console.log('👥  STARTING USER SEEDING (Auth + Firestore)');
    console.log('=============================================\n');

    try {
        // 1. Admin
        await ensureUser({
            email: 'admin@thewarehouse.com',
            role: 'ADMINISTRATOR',
            name: 'System Admin'
        });

        // 2. Manager
        await ensureUser({
            email: 'manager@thewarehouse.com',
            role: 'MANAGER',
            name: 'Operations Manager'
        });

        // 3. Employees
        console.log('   Processing 25 Employees...');
        const employeePromises = [];
        for (let i = 1; i <= 25; i++) {
            const nameIndex = (i - 1) % REALISTIC_NAMES.length;
            const empName = REALISTIC_NAMES[nameIndex] + (i > REALISTIC_NAMES.length ? ` ${Math.ceil(i / REALISTIC_NAMES.length)}` : '');

            employeePromises.push(ensureUser({
                email: `employee${i}@thewarehouse.com`,
                role: 'EMPLOYEE',
                name: empName
            }));
        }

        const results = await Promise.all(employeePromises);
        console.log(`   ✅ Processed ${results.filter(r => r !== null).length} employees.`);

    } catch (error) {
        console.error('Seeding failed:', error);
        process.exit(1);
    }

    console.log('\n=============================================');
    console.log('🎉  USER SEEDING COMPLETE');
    console.log('=============================================\n');
    process.exit(0);
}

seedUsers();
