import { db, auth } from './firebase';
import { doc, getDoc, setDoc, runTransaction, collection, query, where, getDocs } from 'firebase/firestore';
import { createUserWithEmailAndPassword, User as FirebaseUser, updateProfile } from 'firebase/auth';
import { Role, User } from '../types';
import { Organization } from '../types/organization';

export const tenantService = {
    /**
     * Checks if a tenant slug is available.
     * @param slug The requested tenant slug (e.g., 'my-company')
     * @returns true if available, false if taken
     */
    checkAvailability: async (slug: string): Promise<boolean> => {
        // Basic validation
        if (!slug || slug.length < 3) return false;
        const reserved = ['admin', 'system', 'gonow', 'public', 'api'];
        if (reserved.includes(slug)) return false;

        // Check if document exists in organizations collection
        const orgRef = doc(db, 'organizations', slug);
        const orgSnap = await getDoc(orgRef);
        return !orgSnap.exists();
    },

    /**
     * Registers a new tenant and the initial admin user.
     */
    registerTenant: async (
        orgData: { name: string; slug: string; phone: string; tier: string },
        adminData: { name: string; email: string; password: string }
    ): Promise<{ user: User; organization: Organization }> => {

        // 1. Create Auth User
        const userCredential = await createUserWithEmailAndPassword(auth, adminData.email, adminData.password);
        const firebaseUser = userCredential.user;
        await updateProfile(firebaseUser, { displayName: adminData.name });

        // 2. Prepare Data
        const now = new Date().toISOString();
        const tierMap: Record<string, 'TRIAL' | 'PRO' | 'ENTERPRISE'> = {
            'starter': 'TRIAL',
            'pro': 'PRO',
            'enterprise': 'ENTERPRISE'
        };
        const planId = tierMap[orgData.tier] || 'TRIAL';

        // Calculate Trial End Date (14 days from now) if applicable
        const trialEndDate = new Date();
        trialEndDate.setDate(trialEndDate.getDate() + 14);

        const newOrg: Organization = {
            id: orgData.slug,
            slug: orgData.slug,
            name: orgData.name,
            email: adminData.email,
            phone: orgData.phone,
            branding: {
                primaryColor: '#4f46e5', // Indigo-600
                secondaryColor: '#ffffff'
            },
            settings: {
                timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                currency: 'USD',
                language: 'en',
                dateFormat: 'MM/DD/YYYY',
                units: { distance: 'mi', weight: 'lb', volume: 'ft3' }
            },
            features: {
                routeOptimization: true,
                apiAccess: planId !== 'TRIAL',
                whiteLabel: planId === 'ENTERPRISE',
                advancedReporting: planId !== 'TRIAL',
                multipleWarehouses: planId === 'ENTERPRISE'
            },
            subscription: {
                planId: planId,
                status: 'ACTIVE',
                trialEndsAt: planId === 'TRIAL' ? trialEndDate.toISOString() : undefined,
                currentPeriodStart: now,
                currentPeriodEnd: planId === 'TRIAL' ? trialEndDate.toISOString() : new Date(new Date().setMonth(new Date().getMonth() + 1)).toISOString(),
                cancelAtPeriodEnd: false,
                usage: { ordersCount: 0, driversCount: 0, storageUsedBytes: 0, apiCallsCount: 0 }
            } as any,
            ownerId: firebaseUser.uid,
            createdAt: now,
            updatedAt: now
        };

        const newAdminUser: User = {
            id: firebaseUser.uid,
            tenantId: orgData.slug,
            name: adminData.name,
            searchKey: adminData.name.toLowerCase(),
            email: adminData.email,
            phoneNumber: '',
            role: Role.ADMINISTRATOR,
            organizationName: orgData.name
        };

        // 3. Transact: Create Org, User, and Subscription
        await runTransaction(db, async (transaction) => {
            const orgRef = doc(db, 'organizations', orgData.slug);
            const orgDoc = await transaction.get(orgRef);
            if (orgDoc.exists()) {
                throw new Error('Organization ID already taken. Please try another.');
            }

            const userRef = doc(db, 'users', firebaseUser.uid);

            transaction.set(orgRef, newOrg);
            transaction.set(userRef, newAdminUser);
        });

        return { user: newAdminUser, organization: newOrg };
    }
};
