import {
    collection,
    doc,
    getDocs,
    setDoc,
    deleteDoc,
    addDoc,
    updateDoc,
    Timestamp,
    query,
    orderBy,
    limit,
    startAfter,
    where,
    QueryDocumentSnapshot,
    DocumentData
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
    getTotalCount: async (): Promise<number> => {
        try {
            const coll = collection(db, COLLECTION_NAME);
            const snapshot = await getCountFromServer(coll);
            return snapshot.data().count;
        } catch (error) {
            console.error('Error fetching product count:', error);
            return 0;
        }
    },
    // Get products with pagination
    getPaginated: async (lastDoc: QueryDocumentSnapshot<DocumentData> | null = null, pageSize: number = 20): Promise<{ products: Product[], lastVisible: QueryDocumentSnapshot<DocumentData> | null }> => {
        try {
            let q = query(collection(db, COLLECTION_NAME), orderBy('name'), limit(pageSize));

            if (lastDoc) {
                q = query(collection(db, COLLECTION_NAME), orderBy('name'), startAfter(lastDoc), limit(pageSize));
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
    searchProducts: async (term: string): Promise<Product[]> => {
        try {
            const searchTerm = term.toLowerCase();
            // Firestore Prefix Search: searchKey >= term AND searchKey <= term + '\uf8ff'
            const q = query(
                collection(db, COLLECTION_NAME),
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
    getAll: async (): Promise<Product[]> => {
        try {
            const q = query(collection(db, COLLECTION_NAME), orderBy('name'));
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

    // Batch update product quantities
    batchUpdateInventory: async (adjustments: { productId: string, change: number }[]): Promise<void> => {
        try {
            // Since we don't have a backend function for batch updates yet, we'll do it client-side one by one for now.
            // In a production environment with high concurrency, this should be a Transaction or Cloud Function.
            // However, for this MVP/PoC, we will iterate and update.
            // We use getDoc then updateDoc to ensure we are decrementing from current value.

            // Note: Parallel execution might be faster but could hit rate limits if too many. 
            // Sequential is safer for reliability here.
            for (const adj of adjustments) {
                const docRef = doc(db, COLLECTION_NAME, adj.productId);
                const snap = await import('firebase/firestore').then(mod => mod.getDoc(docRef));

                if (snap.exists()) {
                    const currentQty = snap.data().quantity || 0;
                    const newQty = currentQty + adj.change; // change can be negative for deduction
                    await updateDoc(docRef, {
                        quantity: newQty,
                        inStock: newQty > 0 // Auto-update stock status? Or keep it loose? Let's strictly update it.
                        // Actually, user said "support negative qty".
                        // So if newQty <= 0, we mark as out of stock BUT we allow the negative number.
                    });
                }
            }
        } catch (error) {
            console.error('Error updating inventory:', error);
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

    // Seed basic demo data (One-time utility)
    seedDemoProducts: async (): Promise<void> => {
        const PRODUCTS = [
            { name: "Premium A4 Paper", sku: "OFF-001", category: "Office", price: 12.50, unit: "box", inStock: true, quantity: 50 },
            { name: "Wireless Mouse", sku: "ELE-002", category: "Electronics", price: 25.00, unit: "pcs", inStock: true, quantity: 30 },
            { name: "Organic Coffee Beans", sku: "GRO-003", category: "Grocery", price: 18.00, unit: "bag", inStock: true, quantity: 20 },
            { name: "Industrial Tape", sku: "PKG-004", category: "Packaging", price: 5.50, unit: "roll", inStock: true, quantity: 100 },
            { name: "Cleaning Kit", sku: "SUP-005", category: "Supplies", price: 45.00, unit: "kit", inStock: true, quantity: 15 },
        ];

        for (const prod of PRODUCTS) {
            await ProductService.add(prod);
        }
    }
};
