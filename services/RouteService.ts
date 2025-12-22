import { db } from './firebase';
import { doc, getDoc, setDoc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { format } from 'date-fns';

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
