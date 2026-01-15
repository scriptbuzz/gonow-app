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

export const getDeliveryConfig = async (tenantId: string): Promise<DeliveryConfig | null> => {
    try {
        const docRef = doc(db, 'config', tenantId);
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

export const saveDeliveryConfig = async (tenantId: string, config: DeliveryConfig): Promise<void> => {
    const docRef = doc(db, 'config', tenantId);
    await setDoc(docRef, config, { merge: true });
};

// Route ID Logic
// Counters stored in 'counters/{tenantId}'
// ID Format: yyyyMMdd.Sequence (e.g., 20231027.1, 20231027.2)

export const getNextRouteId = async (tenantId: string): Promise<string> => {
    const todayStr = format(new Date(), 'yyyyMMdd');
    const counterRef = doc(db, 'counters', tenantId);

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
        throw error;
    }
};

export const getCurrentRouteId = async (tenantId: string): Promise<string | null> => {
    const counterRef = doc(db, 'counters', tenantId);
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

export const setDailyCounter = async (tenantId: string, count: number): Promise<void> => {
    const todayStr = format(new Date(), 'yyyyMMdd');
    const counterRef = doc(db, 'counters', tenantId);

    await setDoc(counterRef, {
        currentCount: count,
        lastDate: todayStr,
        updatedAt: serverTimestamp()
    }, { merge: true });
};

// --- Pagination & Querying ---

export const getPaginatedRoutes = async (tenantId: string, lastDoc: QueryDocumentSnapshot<DocumentData> | null = null, pageSize: number = 20): Promise<{ routes: Route[], lastVisible: QueryDocumentSnapshot<DocumentData> | null }> => {
    try {
        let q = query(
            collection(db, COLLECTION_NAME),
            where('tenantId', '==', tenantId),
            orderBy('dueDate', 'desc'),
            limit(pageSize)
        );

        if (lastDoc) {
            q = query(
                collection(db, COLLECTION_NAME),
                where('tenantId', '==', tenantId),
                orderBy('dueDate', 'desc'),
                startAfter(lastDoc),
                limit(pageSize)
            );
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

export const getRoutesByDateRange = async (startDate: Date, endDate: Date, tenantId: string): Promise<Route[]> => {
    try {
        const start = Timestamp.fromDate(startDate);
        const end = Timestamp.fromDate(endDate);

        const q = query(
            collection(db, COLLECTION_NAME),
            where('tenantId', '==', tenantId),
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

// LITE version for Calendar Month View
export const getRoutesLiteByDateRange = async (startDate: Date, endDate: Date, tenantId: string): Promise<Route[]> => {
    try {
        const start = Timestamp.fromDate(startDate);
        const end = Timestamp.fromDate(endDate);

        const q = query(
            collection(db, COLLECTION_NAME),
            where('tenantId', '==', tenantId),
            where('dueDate', '>=', start),
            where('dueDate', '<=', end),
            orderBy('dueDate', 'asc')
        );

        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                title: data.title,
                status: data.status,
                assignedTo: data.assignedTo,
                dueDate: data.dueDate?.toDate ? data.dueDate.toDate() : new Date(data.dueDate),
                createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(data.createdAt),
                createdBy: data.createdBy,
                destinations: data.destinations?.map((d: any) => ({
                    customerId: d.customerId,
                    isCompleted: d.isCompleted,
                    completedAt: d.completedAt?.toDate ? d.completedAt.toDate() : (d.completedAt ? new Date(d.completedAt) : undefined)
                })) || [],
            } as Route;
        });
    } catch (error) {
        console.error('Error fetching lite routes by date:', error);
        return [];
    }
};

export const getRoutesByAssignee = async (userId: string, tenantId: string, limitCount: number = 100): Promise<Route[]> => {
    try {
        const q = query(
            collection(db, COLLECTION_NAME),
            where('tenantId', '==', tenantId),
            where('assignedTo', '==', userId),
            limit(limitCount)
        );

        const snapshot = await getDocs(q);
        const routes = snapshot.docs.map(convertRouteDoc);

        return routes.sort((a, b) => new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime());
    } catch (error) {
        console.error('Error fetching routes by assignee:', error);
        return [];
    }
};
