import {
    collection,
    doc,
    getDocs,
    setDoc,
    deleteDoc,
    addDoc,
    updateDoc,
    getDoc,
    Timestamp,
    query,
    orderBy,
    limit,
    startAfter,
    where,
    QueryDocumentSnapshot,
    DocumentData,
    runTransaction
} from 'firebase/firestore';
import { db } from './firebase'; // Ensure you have this exported from firebase.ts
import { Product } from '../types';

const COLLECTION_NAME = 'products';

// Helper to convert Firestore data to Product type
const convertDoc = (doc: any): Product => {
    const data = doc.data();
    return {
        id: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate() || new Date(),
    } as Product;
};

import { getCountFromServer } from 'firebase/firestore';

export const ProductService = {
    // Get Total Count (Aggregation)
    getTotalCount: async (tenantId: string): Promise<number> => {
        try {
            const coll = collection(db, COLLECTION_NAME);
            const q = query(coll, where('tenantId', '==', tenantId));
            const snapshot = await getCountFromServer(q);
            return snapshot.data().count;
        } catch (error) {
            console.error('Error fetching product count:', error);
            return 0;
        }
    },
    // Get products with pagination
    getPaginated: async (tenantId: string, lastDoc: QueryDocumentSnapshot<DocumentData> | null = null, pageSize: number = 20): Promise<{ products: Product[], lastVisible: QueryDocumentSnapshot<DocumentData> | null }> => {
        try {
            let q = query(collection(db, COLLECTION_NAME), where('tenantId', '==', tenantId), orderBy('name'), limit(pageSize));

            if (lastDoc) {
                q = query(collection(db, COLLECTION_NAME), where('tenantId', '==', tenantId), orderBy('name'), startAfter(lastDoc), limit(pageSize));
            }

            const snapshot = await getDocs(q);
            const products = snapshot.docs.map(convertDoc);
            const lastVisible = snapshot.docs[snapshot.docs.length - 1] || null;

            return { products, lastVisible };
        } catch (error) {
            console.error('Error fetching paginated products:', error);
            throw error;
        }
    },

    // Search products (Prefix search)
    searchProducts: async (term: string, tenantId: string): Promise<Product[]> => {
        try {
            const searchTerm = term.toLowerCase();
            // Firestore Prefix Search: searchKey >= term AND searchKey <= term + '\uf8ff'
            const q = query(
                collection(db, COLLECTION_NAME),
                where('tenantId', '==', tenantId),
                where('searchKey', '>=', searchTerm),
                where('searchKey', '<=', searchTerm + '\uf8ff'),
                orderBy('searchKey'),
                limit(50) // Limit search results to 50
            );

            const snapshot = await getDocs(q);
            return snapshot.docs.map(convertDoc);
        } catch (error) {
            console.error('Error searching products:', error);
            return [];
        }
    },

    // Get all products (legacy/small datasets)
    getAll: async (tenantId: string): Promise<Product[]> => {
        try {
            const q = query(collection(db, COLLECTION_NAME), where('tenantId', '==', tenantId), orderBy('name'));
            const snapshot = await getDocs(q);
            return snapshot.docs.map(convertDoc);
        } catch (error) {
            console.error('Error fetching products:', error);
            throw error;
        }
    },

    // Add a new product
    add: async (product: Omit<Product, 'id' | 'createdAt'>): Promise<string> => {
        try {
            const docRef = doc(collection(db, COLLECTION_NAME));
            const quantity = product.quantity !== undefined ? product.quantity : 0;
            await setDoc(docRef, {
                ...product,
                quantity: quantity,
                inStock: quantity > 0,
                searchKey: product.name.toLowerCase(),
                id: docRef.id,
                createdAt: Timestamp.now(),
            });
            return docRef.id;
        } catch (error) {
            console.error('Error adding product:', error);
            throw error;
        }
    },

    // Update a product
    update: async (id: string, updates: Partial<Product>): Promise<void> => {
        try {
            const docRef = doc(db, COLLECTION_NAME, id);
            const finalUpdates = { ...updates };
            if (updates.name) {
                finalUpdates.searchKey = updates.name.toLowerCase();
            }
            if (updates.quantity !== undefined) {
                finalUpdates.inStock = updates.quantity > 0;
            }
            await updateDoc(docRef, finalUpdates);
        } catch (error) {
            console.error('Error updating product:', error);
            throw error;
        }
    },

    // Batch update product quantities (Atomic Transaction)
    batchUpdateInventory: async (adjustments: { productId: string, change: number }[]): Promise<void> => {
        try {
            if (adjustments.length === 0) return;

            await runTransaction(db, async (transaction) => {
                // 1. Prepare refs and Read all documents
                const refs = adjustments.map(adj => ({
                    ref: doc(db, COLLECTION_NAME, adj.productId),
                    change: adj.change
                }));

                const snapshots = await Promise.all(refs.map(r => transaction.get(r.ref)));

                // 2. Calculate and write updates
                snapshots.forEach((snap, index) => {
                    if (snap.exists()) {
                        const currentQty = snap.data().quantity || 0;
                        const newQty = currentQty + refs[index].change;

                        transaction.update(refs[index].ref, {
                            quantity: newQty,
                            inStock: newQty > 0
                        });
                    }
                });
            });
        } catch (error) {
            console.error('Error updating inventory transaction:', error);
            throw error;
        }
    },

    // Delete a product
    delete: async (id: string): Promise<void> => {
        try {
            await deleteDoc(doc(db, COLLECTION_NAME, id));
        } catch (error) {
            console.error('Error deleting product:', error);
            throw error;
        }
    },
};
