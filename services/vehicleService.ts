import { collection, getDocs, query, orderBy, collectionGroup, where, Timestamp } from 'firebase/firestore';
import { db } from './firebase'; // Adjust path if needed
import { Vehicle, MaintenanceRecord } from '../types';

export const VehicleService = {
    getAll: async (): Promise<Vehicle[]> => {
        try {
            const q = query(collection(db, 'vehicles'), orderBy('name'));
            const snapshot = await getDocs(q);
            return snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            } as Vehicle));
        } catch (error) {
            console.error("Error fetching vehicles:", error);
            throw error;
        }
    },

    getAllMaintenanceRecords: async (startDate?: Date, endDate?: Date): Promise<MaintenanceRecord[]> => {
        try {
            // We'll fetch all vehicles first, then their maintenance logs.
            // This avoids the requirement for a 'collectionGroup' index which might be missing.
            const vehicles = await VehicleService.getAll();
            const allRecords: MaintenanceRecord[] = [];

            const toDate = (val: any) => {
                if (!val) return new Date();
                if (typeof val.toDate === 'function') return val.toDate();
                return new Date(val);
            };

            const maintenancePromises = vehicles.map(async (vehicle) => {
                const q = query(collection(db, 'vehicles', vehicle.id, 'maintenance'), orderBy('date', 'desc'));
                const snapshot = await getDocs(q);
                return snapshot.docs.map(doc => ({
                    id: doc.id,
                    vehicleId: vehicle.id,
                    ...doc.data(),
                    date: toDate(doc.data().date),
                    createdAt: toDate(doc.data().createdAt)
                } as MaintenanceRecord));
            });

            const results = await Promise.all(maintenancePromises);
            results.forEach(records => allRecords.push(...records));

            let finalRecords = allRecords.sort((a, b) => b.date.getTime() - a.date.getTime());

            if (startDate && endDate) {
                finalRecords = finalRecords.filter(r => r.date >= startDate && r.date <= endDate);
            }

            return finalRecords;
        } catch (error) {
            console.error("Error fetching maintenance records:", error);
            return [];
        }
    }
};
