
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
    // Get Total Count (Aggregation)
    getTotalCount: async (): Promise<number> => {
        try {
            const coll = collection(db, COLLECTION_NAME);
            const snapshot = await getCountFromServer(coll);
            return snapshot.data().count;
        } catch (error) {
            console.error('Error fetching user count:', error);
            return 0;
        }
    },

    // Get users with pagination
    getPaginated: async (lastDoc: QueryDocumentSnapshot<DocumentData> | null = null, pageSize: number = 20): Promise<{ users: User[], lastVisible: QueryDocumentSnapshot<DocumentData> | null }> => {
        try {
            let q = query(collection(db, COLLECTION_NAME), orderBy('name'), limit(pageSize));

            if (lastDoc) {
                q = query(collection(db, COLLECTION_NAME), orderBy('name'), startAfter(lastDoc), limit(pageSize));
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

    // Search users (Prefix search on name)
    searchUsers: async (term: string): Promise<User[]> => {
        try {
            const searchTerm = term.toLowerCase();
            // Note: This requires a 'searchKey' field on users for effective prefix search if 'name' is mixed case.
            // For now, assuming we might not have a searchKey on existing users, we'll implement client-side filtering 
            // OR ideally we should add searchKey to users. 
            // Given the constraint of existing data, let's try a simple query first.
            // Firestore is case-sensitive. 

            // To be consistent with ProductService which assumes a searchKey, we *should* really migrate data.
            // But for now, we'll try a `name >= term` query which works if case matches.
            // A better approach without migration for small-medium lists is actually to fetch all (if < 1000) or use a third-party search.
            // However, sticking to the requested pattern:

            // We will fetch by basic name match (case sensitive usually in FS)
            // Or we just rely on client-side search if we are paginating?
            // ProductService does a specific search query.

            // Let's implement a simple query.
            const q = query(
                collection(db, COLLECTION_NAME),
                orderBy('name'),
                where('name', '>=', term),
                where('name', '<=', term + '\uf8ff'),
                limit(50)
            );

            const snapshot = await getDocs(q);
            return snapshot.docs.map(convertDoc);
        } catch (error) {
            console.error('Error searching users:', error);
            return [];
        }
    },

    // Get all users (for dropdowns etc)
    getAll: async (): Promise<User[]> => {
        try {
            const q = query(collection(db, COLLECTION_NAME), orderBy('name'));
            const snapshot = await getDocs(q);
            return snapshot.docs.map(convertDoc);
        } catch (error) {
            console.error('Error fetching all users:', error);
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
