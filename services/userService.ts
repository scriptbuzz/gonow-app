
import {
    collection,
    doc,
    getDocs,
    setDoc,
    deleteDoc,
    updateDoc,
    query,
    orderBy,
    limit,
    startAfter,
    where,
    QueryDocumentSnapshot,
    DocumentData,
    getCountFromServer
} from 'firebase/firestore';
import { db } from './firebase';
import { User, Role } from '../types';

const COLLECTION_NAME = 'users';

// Helper to convert Firestore data to User type
const convertDoc = (doc: any): User => {
    const data = doc.data();
    return {
        id: doc.id,
        ...data
    } as User;
};

export const UserService = {
    // Get Total Count (Aggregation) - Scoped
    getTotalCount: async (tenantId: string): Promise<number> => {
        try {
            const coll = collection(db, COLLECTION_NAME);
            const q = query(coll, where('tenantId', '==', tenantId));
            const snapshot = await getCountFromServer(q);
            return snapshot.data().count;
        } catch (error) {
            console.error('Error fetching user count:', error);
            return 0;
        }
    },

    // Get users with pagination - Scoped
    getPaginated: async (tenantId: string, lastDoc: QueryDocumentSnapshot<DocumentData> | null = null, pageSize: number = 20): Promise<{ users: User[], lastVisible: QueryDocumentSnapshot<DocumentData> | null }> => {
        try {
            let q = query(
                collection(db, COLLECTION_NAME),
                where('tenantId', '==', tenantId),
                orderBy('name'),
                limit(pageSize)
            );

            if (lastDoc) {
                q = query(
                    collection(db, COLLECTION_NAME),
                    where('tenantId', '==', tenantId),
                    orderBy('name'),
                    startAfter(lastDoc),
                    limit(pageSize)
                );
            }

            const snapshot = await getDocs(q);
            const users = snapshot.docs.map(convertDoc);
            const lastVisible = snapshot.docs[snapshot.docs.length - 1] || null;

            return { users, lastVisible };
        } catch (error) {
            console.error('Error fetching paginated users:', error);
            throw error;
        }
    },

    // Search users (Case-insensitive prefix search) - Scoped
    // Note: Firestore requires composite index for [tenantId, searchKey]
    searchUsers: async (tenantId: string, term: string): Promise<User[]> => {
        try {
            const searchTerm = term.toLowerCase();
            const q = query(
                collection(db, COLLECTION_NAME),
                where('tenantId', '==', tenantId),
                orderBy('searchKey'),
                where('searchKey', '>=', searchTerm),
                where('searchKey', '<=', searchTerm + '\uf8ff'),
                limit(50)
            );

            const snapshot = await getDocs(q);
            return snapshot.docs.map(convertDoc);
        } catch (error) {
            console.error('Error searching users:', error);
            return [];
        }
    },

    // Get all users (for dropdowns etc) - Scoped
    getAll: async (tenantId: string): Promise<User[]> => {
        try {
            const q = query(collection(db, COLLECTION_NAME), where('tenantId', '==', tenantId), orderBy('name'));
            const snapshot = await getDocs(q);
            return snapshot.docs.map(convertDoc);
        } catch (error) {
            console.error('Error fetching all users:', error);
            throw error;
        }
    },

    // Create new user (handling Auth + Firestore)
    create: async (tenantId: string, userData: Omit<User, 'id'>): Promise<void> => {
        try {
            // Import adminService here or at top level. 
            // Using dynamic import to avoid circular dependencies if any, though likely safe.
            const { createSecondaryUser } = await import('./adminService');

            // 1. Create in Firebase Auth (Secondary App)
            const newUserAuth = await createSecondaryUser(userData.email, userData.password || 'password123', userData.name);

            // 2. Create in Firestore with correct Tenant ID
            const newUserDoc: User = {
                ...userData,
                id: newUserAuth.uid,
                tenantId: tenantId, // Enforce current tenant
                searchKey: userData.name.toLowerCase(),
                password: '', // Do not store plain text password
                createdAt: new Date(),
                role: userData.role || Role.EMPLOYEE
            };

            await setDoc(doc(db, COLLECTION_NAME, newUserAuth.uid), newUserDoc);
        } catch (error) {
            console.error('Error creating user:', error);
            throw error;
        }
    },

    // Update existing user
    update: async (id: string, updates: Partial<User>): Promise<void> => {
        try {
            const finalUpdates = { ...updates };
            if (updates.name) {
                finalUpdates.searchKey = updates.name.toLowerCase();
            }
            // Remove password if it was passed by accident, though typing prevents it mostly
            delete (finalUpdates as any).password;

            await updateDoc(doc(db, COLLECTION_NAME, id), finalUpdates);
        } catch (error) {
            console.error('Error updating user:', error);
            throw error;
        }
    },

    // Delete user (wrapper)
    delete: async (id: string): Promise<void> => {
        try {
            await deleteDoc(doc(db, COLLECTION_NAME, id));
        } catch (error) {
            console.error('Error deleting user:', error);
            throw error;
        }
    }
};
