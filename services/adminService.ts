import { db } from '../services/firebase';
import { collection, getDocs, query, orderBy, getCountFromServer, where } from 'firebase/firestore';
import { Tenant, User, Role } from '../types';

export interface GlobalStats {
    totalTenants: number;
    totalUsers: number;
    activeRoutes: number;
    activeSystemIssues: number;
}

export const AdminService = {
    /**
     * Fetch all tenants (Organizations).
     * @returns List of Tenant objects
     */
    getAllTenants: async (): Promise<Tenant[]> => {
        try {
            const tenantsRef = collection(db, 'tenants');
            const q = query(tenantsRef, orderBy('createdAt', 'desc'));
            const snapshot = await getDocs(q);

            return snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data(),
                createdAt: doc.data().createdAt?.toDate() || new Date()
            } as Tenant));
        } catch (error) {
            console.error("Error fetching tenants:", error);
            throw error;
        }
    },

    /**
     * Calculates global statistics for the dashboard.
     * Note: This strictly reads metadata to minimize costs where possible, 
     * but 'activeRoutes' across all collections requires multi-query or index.
     */
    getGlobalStats: async (): Promise<GlobalStats> => {
        try {
            // 1. Total Tenants
            const tenantsSnap = await getCountFromServer(collection(db, 'tenants'));

            // 2. Total Users (across all tenants)
            // Note: In a real "sharded" subcollection architecture this is hard, 
            // but we use a root 'users' collection so it's easy.
            const usersSnap = await getCountFromServer(collection(db, 'users'));

            // 3. Active Routes (Today)
            // Getting accurate "Active Routes" global count without iterating all tenants is tricky 
            // if we strictly isolated, but Super Admin has global read.
            // For now, we'll do a simple count of 'routes' collection (which we use).
            const routesSnap = await getCountFromServer(collection(db, 'routes'));

            // 4. System Issues
            const issuesRef = collection(db, 'app_issues');
            const issuesQ = query(issuesRef, where('status', '==', 'PENDING'));
            const issuesSnap = await getCountFromServer(issuesQ);

            return {
                totalTenants: tenantsSnap.data().count,
                totalUsers: usersSnap.data().count,
                activeRoutes: routesSnap.data().count, // Total lifetime routes for now, filtering 'active' globally needs composite index
                activeSystemIssues: issuesSnap.data().count
            };
        } catch (error) {
            console.error("Error fetching global stats:", error);
            return { totalTenants: 0, totalUsers: 0, activeRoutes: 0, activeSystemIssues: 0 };
        }
    }
};
