import { db } from './firebase';
import { doc, runTransaction, setDoc, getDoc } from 'firebase/firestore';

import { format } from 'date-fns';

const COUNTER_DOC_REF = doc(db, 'config', 'counters');

/**
 * Atomically increments the route counter and returns the new ID.
 * Format: YYMMDD.COUNT (e.g., 241209.1)
 */
export const getNextRouteId = async (): Promise<string> => {
    try {
        const todayStr = format(new Date(), 'yyMMdd');

        const newIdString = await runTransaction(db, async (transaction) => {
            const counterDoc = await transaction.get(COUNTER_DOC_REF);

            let lastDateStr = '';
            let currentCount = 0;

            if (counterDoc.exists()) {
                const data = counterDoc.data();
                lastDateStr = data.lastDateStr || '';
                currentCount = data.dailyCount || 0;
            }

            let nextCount = 1;

            if (lastDateStr === todayStr) {
                nextCount = currentCount + 1;
            }
            // If date changed, nextCount remains 1 (reset)

            transaction.set(COUNTER_DOC_REF, {
                lastDateStr: todayStr,
                dailyCount: nextCount
            }, { merge: true });

            return `${todayStr}.${nextCount}`;
        });

        return newIdString;
    } catch (error) {
        console.error("Error getting next route ID:", error);
        throw error;
    }
};

/**
 * Sets the daily counter manually (Admin only).
 * Useful if you want to reset the sequence for TODAY.
 * @param count The number to set as the LAST used count (next will be count + 1)
 */
export const setDailyCounter = async (count: number): Promise<void> => {
    const todayStr = format(new Date(), 'yyMMdd');
    await setDoc(COUNTER_DOC_REF, {
        lastDateStr: todayStr,
        dailyCount: count
    }, { merge: true });
};

/**
 * Gets the current route ID value (last generated).
 */
export const getCurrentRouteId = async (): Promise<string> => {
    const docSnap = await getDoc(COUNTER_DOC_REF);
    if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.lastDateStr && data.dailyCount) {
            return `${data.lastDateStr}.${data.dailyCount}`;
        }
    }
    return `${format(new Date(), 'yyMMdd')}.0`;
};

const SETTINGS_DOC_REF = doc(db, 'config', 'settings');
import { DeliveryConfig } from '../types';

export const getDeliveryConfig = async (): Promise<DeliveryConfig | null> => {
    const docSnap = await getDoc(SETTINGS_DOC_REF);
    if (docSnap.exists()) {
        return docSnap.data() as DeliveryConfig;
    }
    return null;
};

export const saveDeliveryConfig = async (config: DeliveryConfig): Promise<void> => {
    await setDoc(SETTINGS_DOC_REF, config, { merge: true });
};
