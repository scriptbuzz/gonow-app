
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { UserService } from '../services/userService';
import { CustomerService } from '../services/customerService';
import { ProductService } from '../services/productService';
import * as RouteService from '../services/RouteService'; // RouteService exports individual functions
import { db } from '../services/firebase';
import { collection, query, where, getDocs, orderBy, limit, startAfter, Timestamp } from 'firebase/firestore';

// --- Mock Firebase ---
vi.mock('../services/firebase', () => ({
    db: {}
}));

vi.mock('firebase/firestore', () => ({
    collection: vi.fn(),
    doc: vi.fn(),
    getDocs: vi.fn(),
    setDoc: vi.fn(),
    deleteDoc: vi.fn(),
    updateDoc: vi.fn(),
    query: vi.fn(),
    orderBy: vi.fn(),
    limit: vi.fn(),
    startAfter: vi.fn(),
    where: vi.fn(),
    getCountFromServer: vi.fn(),
    getDoc: vi.fn(),
    runTransaction: vi.fn(),
    Timestamp: {
        fromDate: (date: Date) => date,
        now: () => new Date()
    },
    documentId: vi.fn(() => '__name__'),
    QueryDocumentSnapshot: vi.fn(),
}));

describe('Comprehensive Tenant Isolation Audit', () => {
    const TENANT_A = 'tenant-A-uuid';
    const TENANT_B = 'tenant-B-uuid';

    beforeEach(() => {
        vi.clearAllMocks();
        // Default empty response for getDocs to prevent crashes
        (getDocs as any).mockResolvedValue({ docs: [] });
    });

    // Helper to verify that specific 'where' clause was called
    const expectTenantIsolation = (tenantId: string) => {
        expect(where).toHaveBeenCalledWith('tenantId', '==', tenantId);
    };

    describe('UserService Isolation', () => {
        it('getAll should filter by tenantId', async () => {
            await UserService.getAll(TENANT_A);
            expectTenantIsolation(TENANT_A);
            expect(where).not.toHaveBeenCalledWith('tenantId', '==', TENANT_B);
        });

        it('searchUsers should filter by tenantId', async () => {
            await UserService.searchUsers(TENANT_A, 'john');
            expectTenantIsolation(TENANT_A);
        });
    });

    describe('CustomerService Isolation', () => {
        it('getAll should filter by tenantId', async () => {
            await CustomerService.getAll(TENANT_A);
            expectTenantIsolation(TENANT_A);
        });

        it('getPaginated should filter by tenantId', async () => {
            await CustomerService.getPaginated(TENANT_A);
            expectTenantIsolation(TENANT_A);
        });

        it('searchCustomers should filter by tenantId', async () => {
            await CustomerService.searchCustomers('bob', TENANT_A);
            expectTenantIsolation(TENANT_A);
        });

        it('getByIds should filter by tenantId even when fetching by ID', async () => {
            // getByIds actually does `where('tenantId', '==', tenantId)` AND `where(documentId, in, ids)`
            await CustomerService.getByIds(['cust1'], TENANT_A);
            expectTenantIsolation(TENANT_A);
        });
    });

    describe('ProductService Isolation', () => {
        it('getAll should filter by tenantId', async () => {
            await ProductService.getAll(TENANT_A);
            expectTenantIsolation(TENANT_A);
        });

        it('getPaginated should filter by tenantId', async () => {
            await ProductService.getPaginated(TENANT_A);
            expectTenantIsolation(TENANT_A);
        });

        it('searchProducts should filter by tenantId', async () => {
            await ProductService.searchProducts('widget', TENANT_A);
            expectTenantIsolation(TENANT_A);
        });

        it('getTotalCount should filter by tenantId', async () => {
            // Mock getCountFromServer return structure
            const { getCountFromServer } = await import('firebase/firestore');
            (getCountFromServer as any).mockResolvedValue({ data: () => ({ count: 5 }) });

            await ProductService.getTotalCount(TENANT_A);
            expectTenantIsolation(TENANT_A);
        });
    });

    describe('RouteService Isolation', () => {
        it('getPaginatedRoutes should filter by tenantId', async () => {
            await RouteService.getPaginatedRoutes(TENANT_A);
            expectTenantIsolation(TENANT_A);
        });

        it('getRoutesByDateRange should filter by tenantId', async () => {
            await RouteService.getRoutesByDateRange(new Date(), new Date(), TENANT_A);
            expectTenantIsolation(TENANT_A);
        });

        it('getRoutesLiteByDateRange should filter by tenantId', async () => {
            await RouteService.getRoutesLiteByDateRange(new Date(), new Date(), TENANT_A);
            expectTenantIsolation(TENANT_A);
        });

        it('getRoutesByAssignee should filter by tenantId', async () => {
            await RouteService.getRoutesByAssignee('user1', TENANT_A);
            expectTenantIsolation(TENANT_A);
        });
    });

    // Test Cross-contamination Check
    describe('Cross-Contamination Checks', () => {
        it('should never query multiple tenants at once', async () => {
            // Simulate a service call
            await CustomerService.getAll(TENANT_A);

            // Verify we NEVER see TENANT_B in the where clauses
            // This is a bit redundant with above, but explicit "outlier" check
            const calls = (where as any).mock.calls;
            const contamination = calls.some((args: any[]) => args[0] === 'tenantId' && args[2] === TENANT_B);
            expect(contamination).toBe(false);
        });
    });

});
