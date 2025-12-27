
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
    documentId,
    QueryDocumentSnapshot,
    DocumentData,
    getCountFromServer
} from 'firebase/firestore';

import { db } from './firebase';
import { Customer } from '../types';

const COLLECTION_NAME = 'customers';

const convertDoc = (doc: any): Customer => {
    const data = doc.data();
    return {
        id: doc.id,
        ...data
    } as Customer;
};

export const CustomerService = {
    // Get customers with pagination
    getPaginated: async (lastDoc: QueryDocumentSnapshot<DocumentData> | null = null, pageSize: number = 20): Promise<{ customers: Customer[], lastVisible: QueryDocumentSnapshot<DocumentData> | null }> => {
        try {
            let q = query(collection(db, COLLECTION_NAME), orderBy('name'), limit(pageSize));

            if (lastDoc) {
                q = query(collection(db, COLLECTION_NAME), orderBy('name'), startAfter(lastDoc), limit(pageSize));
            }

            const snapshot = await getDocs(q);
            const customers = snapshot.docs.map(convertDoc);
            const lastVisible = snapshot.docs[snapshot.docs.length - 1] || null;

            return { customers, lastVisible };
        } catch (error) {
            console.error('Error fetching paginated customers:', error);
            throw error;
        }
    },

    // Get Total Count (Aggregation)
    getTotalCount: async (): Promise<number> => {
        try {
            const coll = collection(db, COLLECTION_NAME);
            const snapshot = await getCountFromServer(coll);
            return snapshot.data().count;
        } catch (error) {
            console.error('Error fetching customer count:', error);
            return 0;
        }
    },

    // Search customers (Prefix search on name)
    searchCustomers: async (term: string): Promise<Customer[]> => {
        try {
            const searchTerm = term; // Case sensitivity depends on data. Assuming exact casing or need a normalization field like 'searchKey' similar to Products.
            // For now, let's assume we might need a similar 'searchKey' if we want robust search, but I'll stick to simple name query for MVP or reuse the Product pattern if I add searchKey.
            // The Roadmap says "Paginated + Search".
            // Let's rely on 'name' for now, knowing it's case-sensitive in Firestore.

            const q = query(
                collection(db, COLLECTION_NAME),
                where('name', '>=', searchTerm),
                where('name', '<=', searchTerm + '\uf8ff'),
                orderBy('name'),
                limit(50)
            );

            const snapshot = await getDocs(q);
            return snapshot.docs.map(convertDoc);
        } catch (error) {
            console.error('Error searching customers:', error);
            return [];
        }
    },

    // Get customers by IDs
    getByIds: async (ids: string[]): Promise<Customer[]> => {
        if (!ids || ids.length === 0) return [];
        try {
            // Firestore 'in' query supports max 10 items (or 30? No, 30 for 'in' with documentId probably, but safe limit is 10)
            // standard limit is 30 for 'in' queries.
            // We should batch them if ids.length > 30.
            const chunks = [];
            for (let i = 0; i < ids.length; i += 10) {
                chunks.push(ids.slice(i, i + 10));
            }

            const results: Customer[] = [];
            for (const chunk of chunks) {
                const q = query(collection(db, COLLECTION_NAME), where(documentId(), 'in', chunk));
                const snapshot = await getDocs(q);
                results.push(...snapshot.docs.map(convertDoc));
            }
            return results;
        } catch (error) {
            console.error('Error fetching customers by IDs:', error);
            return [];
        }
    },

    // Get all (legacy support if needed, but discouraged for infinite scale)

    getAll: async (): Promise<Customer[]> => {
        try {
            const q = query(collection(db, COLLECTION_NAME), orderBy('name'));
            const snapshot = await getDocs(q);
            return snapshot.docs.map(convertDoc);
        } catch (error) {
            console.error('Error fetching customers:', error);
            throw error;
        }
    },

    add: async (customer: Omit<Customer, 'id'>): Promise<string> => {
        const docRef = doc(collection(db, COLLECTION_NAME));
        await setDoc(docRef, { ...customer, id: docRef.id });
        return docRef.id;
    },

    update: async (id: string, updates: Partial<Customer>): Promise<void> => {
        const docRef = doc(db, COLLECTION_NAME, id);
        await updateDoc(docRef, updates);
    },

    delete: async (id: string): Promise<void> => {
        await deleteDoc(doc(db, COLLECTION_NAME, id));
    }
};
