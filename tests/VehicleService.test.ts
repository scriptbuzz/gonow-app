
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { VehicleService } from '../services/vehicleService';
import { db } from '../services/firebase';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';

vi.mock('../services/firebase', () => ({
    db: {}
}));

vi.mock('firebase/firestore', () => ({
    collection: vi.fn(),
    doc: vi.fn(),
    getDocs: vi.fn(),
    query: vi.fn(),
    orderBy: vi.fn(),
    where: vi.fn(),
    Timestamp: { fromDate: (d: Date) => d }
}));

describe('VehicleService', () => {
    const TEST_TENANT = 'test-tenant';

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('getAll should filter by tenantId', async () => {
        (getDocs as any).mockResolvedValue({ docs: [] });
        await VehicleService.getAll(TEST_TENANT);
        expect(collection).toHaveBeenCalledWith(db, 'vehicles');
        expect(where).toHaveBeenCalledWith('tenantId', '==', TEST_TENANT);
    });

    it('getAllMaintenanceRecords should filter by tenantId', async () => {
        // Mock getAll to return one vehicle
        (getDocs as any)
            .mockResolvedValueOnce({
                // First call: getAll vehicles
                docs: [{
                    id: 'v1',
                    data: () => ({ name: 'Truck 1', tenantId: TEST_TENANT })
                }]
            })
            .mockResolvedValueOnce({
                // Second call: maintenance records for v1
                docs: []
            });

        await VehicleService.getAllMaintenanceRecords(TEST_TENANT);

        // Verify first call uses tenantId
        expect(where).toHaveBeenCalledWith('tenantId', '==', TEST_TENANT);
        // Verify we fetched vehicles
        expect(collection).toHaveBeenCalledWith(db, 'vehicles');
    });
});
