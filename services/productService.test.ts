import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ProductService } from './productService';
import { db } from './firebase';
import { collection, query, orderBy, limit, startAfter, where, getDocs, addDoc, setDoc, updateDoc } from 'firebase/firestore';

// Mock Firebase
vi.mock('./firebase', () => ({
    db: {}
}));

vi.mock('firebase/firestore', () => ({
    collection: vi.fn(),
    doc: vi.fn((_db, _coll, id) => ({ id: id || 'mock-id' })),
    getDocs: vi.fn(),
    getDoc: vi.fn(),
    setDoc: vi.fn(),
    deleteDoc: vi.fn(),
    addDoc: vi.fn(),
    updateDoc: vi.fn(),
    Timestamp: {
        now: () => ({ toDate: () => new Date() })
    },
    query: vi.fn(),
    orderBy: vi.fn(),
    limit: vi.fn(),
    startAfter: vi.fn(),
    where: vi.fn()
}));

describe('ProductService', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('add', () => {
        it('should add a product with a lowercase searchKey', async () => {
            const mockProduct = {
                name: 'Test Product',
                sku: 'TP-001',
                category: 'General',
                price: 10,
                unit: 'pcs',
                inStock: true
            };

            await ProductService.add(mockProduct);

            expect(setDoc).toHaveBeenCalledWith(
                expect.anything(),
                expect.objectContaining({
                    name: 'Test Product',
                    searchKey: 'test product'
                })
            );
        });
    });

    describe('update', () => {
        it('should update searchKey when name changes', async () => {
            await ProductService.update('prod-1', { name: 'Updated Name' });

            expect(updateDoc).toHaveBeenCalledWith(
                expect.anything(),
                expect.objectContaining({
                    name: 'Updated Name',
                    searchKey: 'updated name'
                })
            );
        });

        it('should NOT update searchKey when name is NOT changed', async () => {
            await ProductService.update('prod-1', { price: 20 });

            expect(updateDoc).toHaveBeenCalledWith(
                expect.anything(),
                expect.not.objectContaining({
                    searchKey: expect.anything()
                })
            );
        });
    });

    describe('searchProducts', () => {
        it('should query by searchKey using prefix logic', async () => {
            // Mock empty response for simplicity
            (getDocs as any).mockResolvedValue({ docs: [] });

            await ProductService.searchProducts('Apple');

            const searchTerm = 'apple';

            // Verify correct query construction
            expect(where).toHaveBeenCalledWith('searchKey', '>=', searchTerm);
            expect(where).toHaveBeenCalledWith('searchKey', '<=', searchTerm + '\uf8ff');
            expect(limit).toHaveBeenCalledWith(50);
        });
    });

    describe('getPaginated', () => {
        it('should use startAfter if cursor is provided', async () => {
            (getDocs as any).mockResolvedValue({ docs: [] });

            const mockCursor = { id: 'last-doc' } as any;
            await ProductService.getPaginated(mockCursor);

            expect(startAfter).toHaveBeenCalledWith(mockCursor);
            expect(limit).toHaveBeenCalledWith(20);
        });

        it('should NOT use startAfter for first page', async () => {
            (getDocs as any).mockResolvedValue({ docs: [] });

            await ProductService.getPaginated(null);

            expect(startAfter).not.toHaveBeenCalled();
            expect(limit).toHaveBeenCalledWith(20);
        });
    });

    describe('delete', () => {
        it('should delete a product by id', async () => {
            const { deleteDoc, doc } = await import('firebase/firestore');
            await ProductService.delete('prod-delete-id');
            expect(deleteDoc).toHaveBeenCalled();
            // verify doc was called with correct args if possible, but the mock is generic
        });
    });

    describe('batchUpdateInventory', () => {
        it('should update multiple products quantity', async () => {
            // Mock getDoc to return exists=true and some data
            const { getDoc } = await import('firebase/firestore');
            (getDoc as any).mockResolvedValue({
                exists: () => true,
                data: () => ({ quantity: 10 })
            });

            await ProductService.batchUpdateInventory([
                { productId: 'p1', change: -5 },
                { productId: 'p2', change: 2 }
            ]);

            // Expect 2 updates
            expect(updateDoc).toHaveBeenCalledTimes(2);

            // Check first update (p1, 10 - 5 = 5)
            expect(updateDoc).toHaveBeenCalledWith(
                expect.anything(),
                expect.objectContaining({ quantity: 5 })
            );
        });

        it('should ignore non-existent products', async () => {
            const { getDoc } = await import('firebase/firestore');
            (getDoc as any).mockResolvedValue({
                exists: () => false,
                data: () => ({})
            });

            await ProductService.batchUpdateInventory([{ productId: 'ghost', change: -1 }]);

            expect(updateDoc).not.toHaveBeenCalled();
        });
    });
});
