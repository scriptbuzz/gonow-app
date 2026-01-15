import {
    collection,
    getDocs,
    query,
    orderBy,
    where,
    limit,
    startAfter,
    getCountFromServer,
    doc,
    setDoc,
    updateDoc,
    deleteDoc,
    QueryDocumentSnapshot,
    DocumentData
} from 'firebase/firestore';
import { db } from './firebase';
import { Vehicle, MaintenanceRecord } from '../types.ts' // Note: Original was ../types, but I'll use types.ts if it works or just ../types

const COLLECTION_NAME = 'vehicles';

const convertDoc = (snapshot: QueryDocumentSnapshot<DocumentData>): Vehicle => {
    return {
        id: snapshot.id,
        ...snapshot.data()
    } as Vehicle;
};

export const VehicleService = {
    getAll: async (tenantId: string): Promise<Vehicle[]> => {
        try {
            const q = query(collection(db, COLLECTION_NAME), where('tenantId', '==', tenantId), orderBy('name'));
            const snapshot = await getDocs(q);
            return snapshot.docs.map(convertDoc);
        } catch (error) {
            console.error("Error fetching vehicles:", error);
            throw error;
        }
    },

    getPaginated: async (tenantId: string, lastDoc: QueryDocumentSnapshot<DocumentData> | null = null, pageSize: number = 20): Promise<{ vehicles: Vehicle[], lastVisible: QueryDocumentSnapshot<DocumentData> | null }> => {
        try {
            let q = query(
                collection(db, COLLECTION_NAME),
                where('tenantId', '==', tenantId),
                orderBy('name'),
                limit(pageSize)
            );

            if (lastDoc) {
                q = query(
                    collection(db, COLLECTION_NAME),
                    where('tenantId', '==', tenantId),
                    orderBy('name'),
                    startAfter(lastDoc),
                    limit(pageSize)
                );
            }

            const snapshot = await getDocs(q);
            const vehicles = snapshot.docs.map(convertDoc);
            const lastVisible = snapshot.docs[snapshot.docs.length - 1] || null;

            return { vehicles, lastVisible };
        } catch (error) {
            console.error('Error fetching paginated vehicles:', error);
            throw error;
        }
    },

    getTotalCount: async (tenantId: string): Promise<number> => {
        try {
            const q = query(collection(db, COLLECTION_NAME), where('tenantId', '==', tenantId));
            const snapshot = await getCountFromServer(q);
            return snapshot.data().count;
        } catch (error) {
            console.error('Error fetching vehicle count:', error);
            return 0;
        }
    },

    searchVehicles: async (tenantId: string, term: string): Promise<Vehicle[]> => {
        try {
            const searchTerm = term.toLowerCase();
            const q = query(
                collection(db, COLLECTION_NAME),
                where('tenantId', '==', tenantId),
                orderBy('searchKey'),
                where('searchKey', '>=', searchTerm),
                where('searchKey', '<=', searchTerm + '\uf8ff'),
                limit(50)
            );

            const snapshot = await getDocs(q);
            return snapshot.docs.map(convertDoc);
        } catch (error) {
            console.error('Error searching vehicles:', error);
            return [];
        }
    },

    add: async (vehicle: Omit<Vehicle, 'id'>): Promise<string> => {
        if (!vehicle.tenantId) {
            throw new Error("Missing tenantId in VehicleService.add");
        }
        const docRef = doc(collection(db, COLLECTION_NAME));
        const finalVehicle = {
            ...vehicle,
            id: docRef.id,
            searchKey: (vehicle.name || '').toLowerCase(),
            createdAt: new Date()
        };
        await setDoc(docRef, finalVehicle);
        return docRef.id;
    },

    update: async (id: string, updates: Partial<Vehicle>): Promise<void> => {
        const docRef = doc(db, COLLECTION_NAME, id);
        const finalUpdates: any = { ...updates, updatedAt: new Date() };
        if (updates.name) {
            finalUpdates.searchKey = updates.name.toLowerCase();
        }
        await updateDoc(docRef, finalUpdates);
    },

    delete: async (id: string): Promise<void> => {
        await deleteDoc(doc(db, COLLECTION_NAME, id));
    },

    getAllMaintenanceRecords: async (tenantId: string, startDate?: Date, endDate?: Date): Promise<MaintenanceRecord[]> => {
        try {
            const vehicles = await VehicleService.getAll(tenantId);
            const allRecords: MaintenanceRecord[] = [];

            const toDate = (val: any) => {
                if (!val) return new Date();
                if (typeof val.toDate === 'function') return val.toDate();
                return new Date(val);
            };

            const maintenancePromises = vehicles.map(async (vehicle) => {
                const q = query(collection(db, COLLECTION_NAME, vehicle.id, 'maintenance'), orderBy('date', 'desc'));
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
