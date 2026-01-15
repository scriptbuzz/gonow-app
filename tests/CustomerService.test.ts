
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CustomerService } from '../services/customerService';
import { db } from '../services/firebase';
import { collection, query, where, getDocs, orderBy, limit, startAfter } from 'firebase/firestore';

// Mock Firebase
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
    documentId: vi.fn(),
    getCountFromServer: vi.fn(),
}));

describe('CustomerService', () => {
    const TEST_TENANT = 'test-tenant';

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('getAll should filter by tenantId', async () => {
        (getDocs as any).mockResolvedValue({ docs: [] });
        await CustomerService.getAll(TEST_TENANT);
        expect(collection).toHaveBeenCalledWith(db, 'customers');
        expect(where).toHaveBeenCalledWith('tenantId', '==', TEST_TENANT);
        expect(query).toHaveBeenCalled();
    });

    it('getPaginated should filter by tenantId', async () => {
        (getDocs as any).mockResolvedValue({ docs: [] });
        await CustomerService.getPaginated(TEST_TENANT);
        expect(where).toHaveBeenCalledWith('tenantId', '==', TEST_TENANT);
        expect(limit).toHaveBeenCalledWith(20);
    });

    it('searchCustomers should filter by tenantId', async () => {
        (getDocs as any).mockResolvedValue({ docs: [] });
        await CustomerService.searchCustomers('query', TEST_TENANT);
        expect(where).toHaveBeenCalledWith('tenantId', '==', TEST_TENANT);
        expect(orderBy).toHaveBeenCalledWith('searchKey');
    });

    it('getTotalCount should filter by tenantId', async () => {
        const { getCountFromServer } = await import('firebase/firestore');
        (getCountFromServer as any).mockResolvedValue({ data: () => ({ count: 5 }) });

        await CustomerService.getTotalCount(TEST_TENANT);

        expect(where).toHaveBeenCalledWith('tenantId', '==', TEST_TENANT);
        expect(getCountFromServer).toHaveBeenCalled();
    });
});
