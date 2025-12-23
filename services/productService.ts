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
    orderBy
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

export const ProductService = {
    // Get all products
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
            await setDoc(docRef, {
                ...product,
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
            await updateDoc(docRef, { ...updates });
        } catch (error) {
            console.error('Error updating product:', error);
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
