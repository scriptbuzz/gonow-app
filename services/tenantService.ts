import { db } from './firebase';
import { doc, getDoc, setDoc, serverTimestamp, collection, query, where, getDocs } from 'firebase/firestore';
import { Tenant } from '../types';
import { v4 as uuidv4 } from 'uuid';

const COLLECTION_NAME = 'tenants';

export const TenantService = {
    /**
     * Creates a new tenant with a unique UUID.
     * @param name The display name of the tenant/organization
     * @param createdBy The user ID of the creator
     * @returns The generated tenant ID (UUID)
     */
    createTenant: async (name: string, createdBy: string): Promise<string> => {
        const tenantId = uuidv4();
        const tenantRef = doc(db, COLLECTION_NAME, tenantId);

        const newTenant: Tenant = {
            id: tenantId,
            name: name,
            createdAt: new Date(),
            createdBy: createdBy
        };

        await setDoc(tenantRef, {
            ...newTenant,
            createdAt: serverTimestamp()
        });

        return tenantId;
    },

    /**
     * Retrieves a tenant by its unique ID.
     * @param tenantId The UUID of the tenant
     * @returns The Tenant object or null if not found
     */
    getTenant: async (tenantId: string): Promise<Tenant | null> => {
        try {
            const docRef = doc(db, COLLECTION_NAME, tenantId);
            const docSnap = await getDoc(docRef);

            if (docSnap.exists()) {
                const data = docSnap.data();
                return {
                    id: docSnap.id,
                    name: data.name,
                    createdBy: data.createdBy,
                    createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(data.createdAt)
                } as Tenant;
            }
            return null;
        } catch (error) {
            console.error("Error fetching tenant:", error);
            throw error;
        }
    },

    /**
     * Optional: Check if a tenant ID exists (for validation).
     */
    isValidTenantId: async (tenantId: string): Promise<boolean> => {
        const tenant = await TenantService.getTenant(tenantId);
        return !!tenant;
    },

    /**
     * Registers a new tenant and the initial admin user.
     */
    registerTenant: async (orgData: { name: string, phone: string, tier: string }, adminData: { name: string, email: string, password: string }) => {
        try {
            // Dynamic imports to avoid issues if not used elsewhere/circular deps
            const { createUserWithEmailAndPassword } = await import('firebase/auth');
            const { auth } = await import('./firebase');
            const { Role } = await import('../types');

            // 1. Create Auth User
            const userCredential = await createUserWithEmailAndPassword(auth, adminData.email, adminData.password);
            const user = userCredential.user;

            // 2. Create Tenant
            const tenantId = await TenantService.createTenant(orgData.name, user.uid);

            // 3. Create User Profile
            const userRef = doc(db, 'users', user.uid);
            await setDoc(userRef, {
                id: user.uid,
                tenantId: tenantId,
                organizationName: orgData.name,
                name: adminData.name,
                email: adminData.email,
                phoneNumber: orgData.phone,
                role: Role.MANAGER, // Initial user is Manager/Admin
                createdAt: serverTimestamp(),
                searchKey: adminData.name.toLowerCase()
            });

            return { user: { uid: user.uid, email: user.email }, tenantId };
        } catch (error) {
            console.error("Error registering tenant:", error);
            throw error;
        }
    },

    /**
     * Check availability of a slug. 
     * Deprecated: We use UUIDs now, so this always returns true or can be removed if UI is updated.
     */
    checkAvailability: async (slug: string): Promise<boolean> => {
        return true;
    }
};
