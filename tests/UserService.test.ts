
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { UserService } from '../services/userService';
import { db } from '../services/firebase';
import { collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';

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
    getCountFromServer: vi.fn(),
    QueryDocumentSnapshot: vi.fn(),
}));

describe('UserService', () => {
    const mockTenantId = 'tenant-123';

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('searchUsers should include tenantId in query', async () => {
        const mockDocs = [{
            id: 'user1',
            data: () => ({ name: 'Test User', tenantId: mockTenantId })
        }];
        (getDocs as any).mockResolvedValue({ docs: mockDocs });

        await UserService.searchUsers(mockTenantId, 'test');

        expect(collection).toHaveBeenCalledWith(db, 'users');
        expect(where).toHaveBeenCalledWith('tenantId', '==', mockTenantId);
        expect(orderBy).toHaveBeenCalledWith('searchKey');
        expect(query).toHaveBeenCalled();
    });

    it('getAll should include tenantId in query', async () => {
        const mockDocs = [{
            id: 'user1',
            data: () => ({ name: 'Test User', tenantId: mockTenantId })
        }];
        (getDocs as any).mockResolvedValue({ docs: mockDocs });

        await UserService.getAll(mockTenantId);

        expect(collection).toHaveBeenCalledWith(db, 'users');
        expect(where).toHaveBeenCalledWith('tenantId', '==', mockTenantId);
        expect(query).toHaveBeenCalled();
    });
});
