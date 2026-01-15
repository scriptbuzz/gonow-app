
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
    getPaginated: async (tenantId: string, lastDoc: QueryDocumentSnapshot<DocumentData> | null = null, pageSize: number = 20): Promise<{ customers: Customer[], lastVisible: QueryDocumentSnapshot<DocumentData> | null }> => {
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
            const customers = snapshot.docs.map(convertDoc);
            const lastVisible = snapshot.docs[snapshot.docs.length - 1] || null;

            return { customers, lastVisible };
        } catch (error) {
            console.error('Error fetching paginated customers:', error);
            throw error;
        }
    },

    // Get Total Count (Aggregation)
    getTotalCount: async (tenantId: string): Promise<number> => {
        try {
            const coll = collection(db, COLLECTION_NAME);
            const q = query(coll, where('tenantId', '==', tenantId));
            const snapshot = await getCountFromServer(q);
            return snapshot.data().count;
        } catch (error) {
            console.error('Error fetching customer count:', error);
            return 0;
        }
    },

    // Search customers (Case-insensitive prefix search)
    searchCustomers: async (term: string, tenantId: string): Promise<Customer[]> => {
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
            console.error('Error searching customers:', error);
            return [];
        }
    },

    // Get customers by IDs
    getByIds: async (ids: string[], tenantId: string): Promise<Customer[]> => {
        if (!ids || ids.length === 0 || !tenantId) return [];
        try {
            const chunks = [];
            for (let i = 0; i < ids.length; i += 10) {
                chunks.push(ids.slice(i, i + 10));
            }

            const results: Customer[] = [];
            for (const chunk of chunks) {
                const q = query(
                    collection(db, COLLECTION_NAME),
                    where('tenantId', '==', tenantId),
                    where(documentId(), 'in', chunk)
                );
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
    getAll: async (tenantId: string): Promise<Customer[]> => {
        try {
            const q = query(collection(db, COLLECTION_NAME), where('tenantId', '==', tenantId), orderBy('name'));
            const snapshot = await getDocs(q);
            return snapshot.docs.map(convertDoc);
        } catch (error) {
            console.error('Error fetching customers:', error);
            throw error;
        }
    },

    add: async (customer: Omit<Customer, 'id'>): Promise<string> => {
        if (!customer.tenantId) {
            throw new Error("Missing tenantId in CustomerService.add");
        }
        const docRef = doc(collection(db, COLLECTION_NAME));
        const finalCustomer = {
            ...customer,
            id: docRef.id,
            searchKey: (customer.name || '').toLowerCase(),
            createdAt: new Date().toISOString()
        };
        await setDoc(docRef, finalCustomer);
        return docRef.id;
    },

    update: async (id: string, updates: Partial<Customer>): Promise<void> => {
        const docRef = doc(db, COLLECTION_NAME, id);
        const finalUpdates: any = { ...updates, updatedAt: new Date().toISOString() };
        if (updates.name) {
            finalUpdates.searchKey = updates.name.toLowerCase();
        }
        await updateDoc(docRef, finalUpdates);
    },

    delete: async (id: string): Promise<void> => {
        await deleteDoc(doc(db, COLLECTION_NAME, id));
    }
};
