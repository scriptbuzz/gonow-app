import { describe, it, expect, vi, beforeEach } from 'vitest';
import { tenantService } from '../services/tenantService';
import { doc, getDoc, runTransaction } from 'firebase/firestore';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';

// Mock Firebase
vi.mock('../services/firebase', () => ({
    db: {},
    auth: {}
}));

vi.mock('firebase/firestore', () => ({
    doc: vi.fn(),
    getDoc: vi.fn(),
    runTransaction: vi.fn(),
    collection: vi.fn(),
    query: vi.fn(),
    where: vi.fn(),
    getDocs: vi.fn(),
}));

vi.mock('firebase/auth', () => ({
    createUserWithEmailAndPassword: vi.fn(),
    updateProfile: vi.fn(),
}));

describe('TenantService', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('checkAvailability', () => {
        it('should return false for existing slug', async () => {
            (doc as any).mockReturnValue({});
            (getDoc as any).mockResolvedValue({ exists: () => true });

            const result = await tenantService.checkAvailability('existing-slug');
            expect(result).toBe(false);
        });

        it('should return true for new slug', async () => {
            (doc as any).mockReturnValue({});
            (getDoc as any).mockResolvedValue({ exists: () => false });

            const result = await tenantService.checkAvailability('new-slug');
            expect(result).toBe(true);
        });

        it('should return false for reserved words', async () => {
            const result = await tenantService.checkAvailability('admin');
            expect(result).toBe(false);
        });
    });

    describe('registerTenant', () => {
        it('should create organization and admin user', async () => {
            // Mock Auth Success
            const mockUser = { uid: 'user123', email: 'admin@acme.com' };
            (createUserWithEmailAndPassword as any).mockResolvedValue({ user: mockUser });
            (updateProfile as any).mockResolvedValue(undefined);

            // Mock Transaction
            (runTransaction as any).mockImplementation(async (db, updateFunction) => {
                const transaction = {
                    get: vi.fn().mockResolvedValue({ exists: () => false }), // Org doesn't exist
                    set: vi.fn(),
                };
                await updateFunction(transaction);

                // Verify logic inside transaction
                // expect(transaction.set).toHaveBeenCalledTimes(2); // One for Org, one for User
                return true;
            });

            const orgData = { name: 'Acme Corp', slug: 'acme-corp', phone: '123', tier: 'pro' };
            const adminData = { name: 'Alice', email: 'admin@acme.com', password: 'password' };

            const result = await tenantService.registerTenant(orgData, adminData);

            expect(createUserWithEmailAndPassword).toHaveBeenCalled();
            expect(result.user.role).toBe('ADMINISTRATOR');
            expect(result.user.tenantId).toBe('acme-corp');
            expect(result.organization.features.routeOptimization).toBe(true);
            expect(result.organization.branding.primaryColor).toBe('#4f46e5');
        });
    });
});
