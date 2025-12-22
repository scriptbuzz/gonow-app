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

    // Seed basic candy data (One-time utility)
    seedCandies: async (): Promise<void> => {
        const CANDIES = [
            { name: "Galactic Gummies", sku: "CDY-001", category: "Candy", price: 2.50, unit: "pack", inStock: true, quantity: 150 },
            { name: "Nebula Nougat", sku: "CDY-002", category: "Candy", price: 1.75, unit: "bar", inStock: true, quantity: 85 },
            { name: "Solar Sours", sku: "CDY-003", category: "Candy", price: 3.00, unit: "bag", inStock: true, quantity: 200 },
            { name: "Comet Crunch", sku: "CDY-004", category: "Candy", price: 1.50, unit: "bar", inStock: true, quantity: 45 },
            { name: "Stardust Lollipops", sku: "CDY-005", category: "Candy", price: 0.50, unit: "pc", inStock: true, quantity: 500 },
        ];

        for (const candy of CANDIES) {
            await ProductService.add(candy);
        }
    }
};
