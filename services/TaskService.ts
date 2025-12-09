import { db } from './firebase';
import { doc, runTransaction, setDoc, getDoc } from 'firebase/firestore';

const COUNTER_DOC_REF = doc(db, 'config', 'counters');

/**
 * Atomically increments the route counter and returns the new ID.
 * If the counter document doesn't exist, it initializes it.
 */
export const getNextRouteId = async (): Promise<number> => {
    try {
        const newId = await runTransaction(db, async (transaction) => {
            const counterDoc = await transaction.get(COUNTER_DOC_REF);

            let currentId = 1000; // Default starting ID
            if (counterDoc.exists()) {
                const data = counterDoc.data();
                if (data.lastRouteId) {
                    currentId = data.lastRouteId;
                }
            }

            const nextId = currentId + 1;
            transaction.set(COUNTER_DOC_REF, { lastRouteId: nextId }, { merge: true });
            return nextId;
        });

        return newId;
    } catch (error) {
        console.error("Error getting next route ID:", error);
        throw error;
    }
};

/**
 * Sets the starting route ID manually (Admin only).
 * @param startId The number to start the counter from (next ID will be startId + 1)
 */
export const setRouteCounterStart = async (startId: number): Promise<void> => {
    await setDoc(COUNTER_DOC_REF, { lastRouteId: startId }, { merge: true });
};

/**
 * Gets the current route ID value.
 */
export const getCurrentRouteId = async (): Promise<number> => {
    const docSnap = await getDoc(COUNTER_DOC_REF);
    if (docSnap.exists() && docSnap.data().lastRouteId) {
        return docSnap.data().lastRouteId;
    }
    return 1000;
};
