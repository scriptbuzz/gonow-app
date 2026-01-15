import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as routeService from '../services/RouteService';
import { db } from '../services/firebase';
import { runTransaction, getDoc, setDoc, doc } from 'firebase/firestore';
import { format } from 'date-fns';

// Mock Firebase services
vi.mock('../services/firebase', () => ({
    db: {},
}));

const { mockRunTransaction, mockGetDoc, mockSetDoc, mockDoc } = vi.hoisted(() => {
    return {
        mockRunTransaction: vi.fn(),
        mockGetDoc: vi.fn(),
        mockSetDoc: vi.fn(),
        mockDoc: vi.fn(() => ({ id: 'mockDocRef' })),
    };
});

vi.mock('firebase/firestore', () => ({
    getFirestore: vi.fn(),
    doc: (...args: any[]) => (mockDoc as any)(...args),
    runTransaction: (...args: any[]) => (mockRunTransaction as any)(...args),
    getDoc: (...args: any[]) => (mockGetDoc as any)(...args),
    setDoc: (...args: any[]) => (mockSetDoc as any)(...args),
    collection: vi.fn(),
    serverTimestamp: vi.fn(),
    getDocs: vi.fn(),
    query: vi.fn(),
    where: vi.fn(),
    orderBy: vi.fn(),
    limit: vi.fn(),
    startAfter: vi.fn(),
    Timestamp: { fromDate: (d: Date) => d }
}));

describe('RouteService', () => {
    const todayStr = format(new Date(), 'yyyyMMdd');

    const TEST_TENANT_ID = 'test-tenant';

    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('getNextRouteId', () => {
        it('should initialize counter to .1 if no document exists', async () => {
            // Mock transaction execution
            mockRunTransaction.mockImplementation(async (db, updateFunction) => {
                // Mock transaction object
                const transaction = {
                    get: vi.fn().mockResolvedValue({
                        exists: () => false,
                        data: () => ({}),
                    }),
                    set: vi.fn(),
                };
                return updateFunction(transaction);
            });

            const result = await routeService.getNextRouteId(TEST_TENANT_ID);

            expect(result).toBe(`${todayStr}.1`);
            expect(mockRunTransaction).toHaveBeenCalled();
            // Verify doc ref was called with tenantId? 
            // Since mockDoc returns a static object, we can't easily verify the path unless we spy on `doc`.
            // But we can verify it ran.
        });

        it('should increment counter if date matches', async () => {
            mockRunTransaction.mockImplementation(async (db, updateFunction) => {
                const transaction = {
                    get: vi.fn().mockResolvedValue({
                        exists: () => true,
                        data: () => ({ lastDate: todayStr, currentCount: 5 }),
                    }),
                    set: vi.fn(),
                };
                return updateFunction(transaction);
            });

            const result = await routeService.getNextRouteId(TEST_TENANT_ID);
            expect(result).toBe(`${todayStr}.6`);
        });

        it('should reset counter to .1 if date has changed', async () => {
            const yesterdayStr = '230101'; // Some old date

            mockRunTransaction.mockImplementation(async (db, updateFunction) => {
                const transaction = {
                    get: vi.fn().mockResolvedValue({
                        exists: () => true,
                        data: () => ({ lastDate: yesterdayStr, currentCount: 100 }),
                    }),
                    set: vi.fn(),
                };
                return updateFunction(transaction);
            });

            const result = await routeService.getNextRouteId(TEST_TENANT_ID);
            expect(result).toBe(`${todayStr}.1`);
        });
        it('should return an ID matching the format YYYYMMDD.Sequence', async () => {
            mockRunTransaction.mockImplementation(async (db, updateFunction) => {
                const transaction = {
                    get: vi.fn().mockResolvedValue({
                        exists: () => true,
                        data: () => ({ lastDate: todayStr, currentCount: 41 }),
                    }),
                    set: vi.fn(),
                };
                return updateFunction(transaction);
            });

            const result = await routeService.getNextRouteId(TEST_TENANT_ID);
            // Regex: 8 digits (YYYYMMDD) + dot + 1 or more digits
            expect(result).toMatch(/^\d{8}\.\d+$/);
        });
    });

    describe('getCurrentRouteId', () => {
        it('should return last stored id if exists', async () => {
            mockGetDoc.mockResolvedValue({
                exists: () => true,
                data: () => ({ lastDate: todayStr, currentCount: 10 }),
            });

            const result = await routeService.getCurrentRouteId(TEST_TENANT_ID);
            expect(result).toBe(`${todayStr}.10`);
        });

        it('should return default .0 if no doc exists', async () => {
            mockGetDoc.mockResolvedValue({
                exists: () => false,
            });

            const result = await routeService.getCurrentRouteId(TEST_TENANT_ID);
            expect(result).toBeNull();
        });
    });

    describe('setDailyCounter', () => {
        it('should set the daily counter with correct structure', async () => {
            await routeService.setDailyCounter(TEST_TENANT_ID, 50);

            expect(mockSetDoc).toHaveBeenCalledWith(
                expect.anything(), // Ref
                { lastDate: todayStr, currentCount: 50, updatedAt: undefined },
                { merge: true }
            );
        });
    });

    describe('getDeliveryConfig', () => {
        it('should return config data if exists', async () => {
            const mockConfig = { warehouseLocation: { coordinates: { lat: 10, lng: 10 } } };
            mockGetDoc.mockResolvedValue({
                exists: () => true,
                data: () => mockConfig,
            });

            const result = await routeService.getDeliveryConfig(TEST_TENANT_ID);
            expect(result).toEqual(mockConfig);
        });

        it('should return null if not exists', async () => {
            mockGetDoc.mockResolvedValue({
                exists: () => false,
            });

            const result = await routeService.getDeliveryConfig(TEST_TENANT_ID);
            expect(result).toBeNull();
        });
    });

    describe('Query Methods', () => {
        it('getPaginatedRoutes should filter by tenantId', async () => {
            const { getDocs, where, limit, orderBy, query } = await import('firebase/firestore');
            (getDocs as any).mockResolvedValue({ docs: [] });

            await routeService.getPaginatedRoutes(TEST_TENANT_ID);

            expect(where).toHaveBeenCalledWith('tenantId', '==', TEST_TENANT_ID);
            expect(orderBy).toHaveBeenCalledWith('dueDate', 'desc');
            expect(limit).toHaveBeenCalledWith(20);
        });

        it('getRoutesByDateRange should filter by tenantId', async () => {
            const { getDocs, where, query } = await import('firebase/firestore');
            (getDocs as any).mockResolvedValue({ docs: [] });

            const start = new Date();
            const end = new Date();
            await routeService.getRoutesByDateRange(start, end, TEST_TENANT_ID);

            expect(where).toHaveBeenCalledWith('tenantId', '==', TEST_TENANT_ID);
            expect(where).toHaveBeenCalledWith('dueDate', '>=', expect.anything());
        });
    });
});
