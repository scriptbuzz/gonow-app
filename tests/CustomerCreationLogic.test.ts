
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { collection, doc, setDoc, updateDoc } from 'firebase/firestore';

// Mock the firebase service module directly
vi.mock('../services/firebase', () => ({
    db: {},
    auth: { languageCode: 'en' }
}));

// Mock Firestore SDK
vi.mock('firebase/firestore', () => ({
    getFirestore: vi.fn(),
    collection: vi.fn(),
    doc: vi.fn(() => ({ id: 'new-customer-id' })),
    setDoc: vi.fn(),
    updateDoc: vi.fn(),
    getDocs: vi.fn(),
    query: vi.fn(),
    where: vi.fn(),
    orderBy: vi.fn(),
    limit: vi.fn(),
    startAfter: vi.fn(),
    documentId: vi.fn(),
    getCountFromServer: vi.fn()
}));

// Ensure firebase/app and auth are mocked if picked up transitively
vi.mock('firebase/app', () => ({
    initializeApp: vi.fn(() => ({}))
}));
vi.mock('firebase/auth', () => ({
    getAuth: vi.fn(() => ({ languageCode: 'en' })),
    onAuthStateChanged: vi.fn()
}));

// Import service AFTER mocks
import { CustomerService } from '../services/customerService';

describe('CustomerService', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('add', () => {
        it('should throw error if tenantId is missing', async () => {
            const customerData = {
                name: 'Test Customer',
                email: 'test@example.com'
            };

            await expect(CustomerService.add(customerData as any))
                .rejects
                .toThrow("Missing tenantId in CustomerService.add");
        });

        it('should successfully add customer with proper searchKey when tenantId is present', async () => {
            const customerData = {
                name: 'Test Customer Alpha',
                tenantId: 'tenant-123',
                email: 'alpha@example.com'
            };

            await CustomerService.add(customerData as any);

            expect(setDoc).toHaveBeenCalledWith(
                expect.objectContaining({ id: 'new-customer-id' }),
                expect.objectContaining({
                    name: 'Test Customer Alpha',
                    tenantId: 'tenant-123',
                    searchKey: 'test customer alpha',
                    id: 'new-customer-id'
                })
            );
        });
    });

    describe('update', () => {
        it('should update searchKey when name changes', async () => {
            const updates = {
                name: 'Updated Name',
            };

            await CustomerService.update('cust-123', updates);

            // updateDoc is called with docRef (mocked object) and updates
            // We can check the second argument
            expect(updateDoc).toHaveBeenCalledWith(
                expect.anything(),
                expect.objectContaining({
                    name: 'Updated Name',
                    searchKey: 'updated name'
                })
            );
        });

        it('should NOT update searchKey when name is not changed', async () => {
            const updates = {
                phone: '555-0123',
            };

            await CustomerService.update('cust-123', updates);

            expect(updateDoc).toHaveBeenCalledWith(
                expect.anything(),
                expect.objectContaining({
                    phone: '555-0123'
                })
            );

            // Check that searchKey is NOT in the calls
            // We access the calls of the mock
            const calls = (updateDoc as any).mock.calls;
            const arg2 = calls[0][1];
            expect(arg2).not.toHaveProperty('searchKey');
        });
    });
});
