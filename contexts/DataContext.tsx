
import React, { createContext, useContext, useEffect, useState } from 'react';
import { collection, onSnapshot, query, where, orderBy, Timestamp, getDocs } from 'firebase/firestore';
import { db } from '../services/firebase';
import { User, Customer, Route } from '../types';
import { useAuth } from './AuthContext';

interface DataContextType {
    users: User[];
    customers: Customer[];
    routes: Route[];
    loading: boolean;
    error: string | null;
    refreshUsers: () => Promise<void>;
}

const DataContext = createContext<DataContextType>({
    users: [],
    customers: [],
    routes: [],
    loading: true,
    error: null,
    refreshUsers: async () => { }
});

export const useData = () => useContext(DataContext);

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { currentUser } = useAuth();
    const [users, setUsers] = useState<User[]>([]);
    const [customers, setCustomers] = useState<Customer[]>([]);
    const [routes, setRoutes] = useState<Route[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Fetch Users (One-time fetch for performance/cost, instead of global listener)
    const fetchUsers = async () => {
        if (!currentUser || !currentUser.tenantId) {
            setUsers([]);
            return;
        }

        try {
            const q = query(collection(db, 'users'), where('tenantId', '==', currentUser.tenantId));
            const querySnapshot = await getDocs(q);
            const fetchedUsers: User[] = [];
            querySnapshot.forEach((doc) => {
                fetchedUsers.push(doc.data() as User);
            });
            setUsers(fetchedUsers);
        } catch (err) {
            console.error("Error fetching users:", err);
            setError("Failed to load team data");
        }
    };

    useEffect(() => {
        fetchUsers();
    }, [currentUser]);

    const refreshUsers = () => fetchUsers();

    // Subscribe to Customers - DISABLED FOR INFINITE SCALE (Stage 3)
    /*
    useEffect(() => {
        if (!currentUser) {
            setCustomers([]);
            return;
        }

        const unsubscribe = onSnapshot(collection(db, 'customers'),
            (snapshot) => {
                const fetchedCustomers: Customer[] = [];
                snapshot.forEach((doc) => {
                    fetchedCustomers.push(doc.data() as Customer);
                });
                setCustomers(fetchedCustomers);
            },
            (err) => {
                console.error("Error fetching customers:", err);
                setError("Failed to load customer data");
            }
        );

        return () => unsubscribe();
    }, [currentUser]);
    */

    // Subscribe to Routes - DISABLED FOR INFINITE SCALE (Stage 3)
    /*
    useEffect(() => {
        if (!currentUser) {
            setRoutes([]);
            return;
        }

        const unsubscribe = onSnapshot(collection(db, 'routes'),
            (snapshot) => {
                const fetchedRoutes: Route[] = [];
                snapshot.forEach((doc) => {
                    const data = doc.data();
                    // Handle dates and potential missing fields safely
                    fetchedRoutes.push({
                        ...data,
                        dueDate: data.dueDate?.toDate ? data.dueDate.toDate() : new Date(data.dueDate),
                        createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(data.createdAt),
                        destinations: data.destinations?.map((d: any) => ({
                            ...d,
                            completedAt: d.completedAt?.toDate ? d.completedAt.toDate() : (d.completedAt ? new Date(d.completedAt) : undefined)
                        })) || []
                    } as Route);
                });
                setRoutes(fetchedRoutes);
                setLoading(false); // Assume initial load complete when routes return (simplification)
            },
            (err) => {
                console.error("Error fetching routes:", err);
                setError("Failed to load route data");
                setLoading(false);
            }
        );

        return () => unsubscribe();
    }, [currentUser]);
    */

    // Set loading to false immediately for routes/customers since we don't fetch them here anymore
    useEffect(() => {
        setLoading(false);
    }, []);

    return (
        <DataContext.Provider value={{ users, customers, routes, loading, error, refreshUsers }}>
            {children}
        </DataContext.Provider>
    );
};
