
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

    // Search users (Case-insensitive prefix search)
    searchUsers: async (term: string): Promise<User[]> => {
        try {
            const searchTerm = term.toLowerCase();
            const q = query(
                collection(db, COLLECTION_NAME),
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
