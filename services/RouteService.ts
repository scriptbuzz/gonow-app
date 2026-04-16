import { db } from './firebase';
import { doc, getDoc, setDoc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { format } from 'date-fns';
import { Route } from '../types';
import { collection, query, orderBy, limit, startAfter, where, getDocs, QueryDocumentSnapshot, DocumentData, Timestamp } from 'firebase/firestore';

const COLLECTION_NAME = 'routes';

// Helper to convert Firestore formatted route
const convertRouteDoc = (doc: any): Route => {
    const data = doc.data();
    return {
        id: doc.id,
        ...data,
        dueDate: data.dueDate?.toDate ? data.dueDate.toDate() : new Date(data.dueDate),
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(data.createdAt),
        // deep convert timestamps in nested arrays if needed
        destinations: data.destinations?.map((d: any) => ({
            ...d,
            completedAt: d.completedAt?.toDate ? d.completedAt.toDate() : (d.completedAt ? new Date(d.completedAt) : undefined)
        })) || []
    } as Route;
}


export interface DeliveryConfig {
    warehouseLocation?: {
        name: string;
        coordinates?: {
            lat: number;
            lng: number;
        };
        geoLocation?: string; // URL
    };
    enableCamera?: boolean;
    blockUploads?: boolean;
}

export const getDeliveryConfig = async (): Promise<DeliveryConfig | null> => {
    try {
        const docRef = doc(db, 'config', 'settings'); // Using 'settings' based on security rules & assumption
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            return docSnap.data() as DeliveryConfig;
        }
        return null;
    } catch (error) {
        console.error("Error getting delivery config:", error);
        return null;
    }
};

export const saveDeliveryConfig = async (config: DeliveryConfig): Promise<void> => {
    const docRef = doc(db, 'config', 'settings');
    await setDoc(docRef, config, { merge: true });
};

// Route ID Logic
// We use a daily counter stored in 'config/counters'
// ID Format: yyyyMMdd.Sequence (e.g., 20231027.1, 20231027.2)

export const getNextRouteId = async (): Promise<string> => {
    const todayStr = format(new Date(), 'yyyyMMdd');
    const counterRef = doc(db, 'config', 'counters');

    try {
        const newId = await runTransaction(db, async (transaction) => {
            const counterDoc = await transaction.get(counterRef);

            let currentCount = 0;
            let lastDate = '';

            if (counterDoc.exists()) {
                const data = counterDoc.data();
                currentCount = data.currentCount || 0;
                lastDate = data.lastDate || '';
            }

            // Reset if new day
            if (lastDate !== todayStr) {
                currentCount = 0;
                lastDate = todayStr;
            }

            const nextCount = currentCount + 1;

            transaction.set(counterRef, {
                currentCount: nextCount,
                lastDate: lastDate, // Ensure date is set
                updatedAt: serverTimestamp()
            }, { merge: true });

            return `${todayStr}.${nextCount}`;
        });

        return newId;
    } catch (error) {
        console.error("Error generating route ID:", error);
        // Fallback?
        throw error;
    }
};

export const getCurrentRouteId = async (): Promise<string | null> => {
    const counterRef = doc(db, 'config', 'counters');
    try {
        const docSnap = await getDoc(counterRef);
        if (docSnap.exists()) {
            const data = docSnap.data();
            if (data.lastDate && data.currentCount) {
                return `${data.lastDate}.${data.currentCount}`;
            }
        }
        return null;
    } catch (error) {
        console.error("Error fetching current route ID:", error);
        return null;
    }
};

export const setDailyCounter = async (count: number): Promise<void> => {
    const todayStr = format(new Date(), 'yyyyMMdd');
    const counterRef = doc(db, 'config', 'counters');

    await setDoc(counterRef, {
        currentCount: count,
        lastDate: todayStr,
        updatedAt: serverTimestamp()
    }, { merge: true });
};

// --- Pagination & Querying ---

export const getPaginatedRoutes = async (lastDoc: QueryDocumentSnapshot<DocumentData> | null = null, pageSize: number = 20): Promise<{ routes: Route[], lastVisible: QueryDocumentSnapshot<DocumentData> | null }> => {
    try {
        // Order by createdAt desc by default
        let q = query(collection(db, COLLECTION_NAME), orderBy('dueDate', 'desc'), limit(pageSize));

        if (lastDoc) {
            q = query(collection(db, COLLECTION_NAME), orderBy('dueDate', 'desc'), startAfter(lastDoc), limit(pageSize));
        }

        const snapshot = await getDocs(q);
        const routes = snapshot.docs.map(convertRouteDoc);
        const lastVisible = snapshot.docs[snapshot.docs.length - 1] || null;

        return { routes, lastVisible };
    } catch (error) {
        console.error('Error fetching paginated routes:', error);
        throw error;
    }
};

export const getRoutesByDateRange = async (startDate: Date, endDate: Date): Promise<Route[]> => {
    try {
        // Firestore queries matching date range
        // Note: This requires an index on dueDate
        const start = Timestamp.fromDate(startDate);
        const end = Timestamp.fromDate(endDate);

        const q = query(
            collection(db, COLLECTION_NAME),
            where('dueDate', '>=', start),
            where('dueDate', '<=', end),
            orderBy('dueDate', 'asc')
        );

        const snapshot = await getDocs(q);
        return snapshot.docs.map(convertRouteDoc);
    } catch (error) {
        console.error('Error fetching routes by date:', error);
        return [];
    }
};

// LITE version for Calendar Month View (Network optimization not possible without backend changes, but Logic/Memory optimization)
// Strips heavy fields like description, photos, and item lists to reduce React state memory usage and processing.
export const getRoutesLiteByDateRange = async (startDate: Date, endDate: Date): Promise<Route[]> => {
    try {
        const start = Timestamp.fromDate(startDate);
        const end = Timestamp.fromDate(endDate);

        const q = query(
            collection(db, COLLECTION_NAME),
            where('dueDate', '>=', start),
            where('dueDate', '<=', end),
            orderBy('dueDate', 'asc')
        );

        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => {
            const data = doc.data();
            // Manually construct LITE object
            return {
                id: doc.id,
                title: data.title,
                status: data.status,
                assignedTo: data.assignedTo,
                dueDate: data.dueDate?.toDate ? data.dueDate.toDate() : new Date(data.dueDate),
                createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(data.createdAt),
                createdBy: data.createdBy,
                // Keep minimal destination info for Customer ID (Color)
                destinations: data.destinations?.map((d: any) => ({
                    customerId: d.customerId,
                    isCompleted: d.isCompleted,
                    completedAt: d.completedAt?.toDate ? d.completedAt.toDate() : (d.completedAt ? new Date(d.completedAt) : undefined)
                })) || [],
                // Omit description
            } as Route;
        });
    } catch (error) {
        console.error('Error fetching lite routes by date:', error);
        return [];
    }
};

export const getRoutesByAssignee = async (userId: string, limitCount: number = 100): Promise<Route[]> => {
    try {
        // Query routes assigned to the user
        // Note: Ordering usually requires a composite index: assignedTo ASC, dueDate DESC or ASC
        // If index is missing, this might fail unless we remove orderBy.
        // For safety, we fetch then sort in memory since limit is small.
        const q = query(
            collection(db, COLLECTION_NAME),
            where('assignedTo', '==', userId),
            limit(limitCount)
        );

        const snapshot = await getDocs(q);
        const routes = snapshot.docs.map(convertRouteDoc);

        // Client-side sort to avoid missing index errors
        return routes.sort((a, b) => new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime());
    } catch (error) {
        console.error('Error fetching routes by assignee:', error);
        return [];
    }
};
