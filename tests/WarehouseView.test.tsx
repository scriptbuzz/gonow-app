import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { WarehouseView } from '../components/WarehouseView';
import { ProductService } from '../services/productService';
import * as firestore from 'firebase/firestore';

// Mock Firebase Service
vi.mock('../services/firebase', () => ({
    db: {},
    auth: {}
}));

// Mock RouteService
vi.mock('../services/RouteService', () => ({
    getRoutesByDateRange: vi.fn(),
}));

// Mock AuthContext
vi.mock('../contexts/AuthContext', () => ({
    useAuth: () => ({
        currentUser: { tenantId: 'test-tenant' }
    })
}));

// Mock ProductService
vi.mock('../services/productService', () => ({
    ProductService: {
        getAll: vi.fn(),
    }
}));

// Mock Translations
vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string, defaultVal: string) => defaultVal || key,
        i18n: { language: 'en' }
    })
}));

// Mock Firestore
vi.mock('firebase/firestore', () => ({
    getDocs: vi.fn(),
    collection: vi.fn(),
    query: vi.fn(),
    where: vi.fn(),
    Timestamp: {
        fromDate: vi.fn()
    }
}));

// Mock PageHeader to avoid complexity
vi.mock('../components/PageHeader', () => ({
    PageHeader: ({ title, actions, mobileActions }: any) => (
        <div data-testid="page-header">
            {title}
            {actions}
        </div>
    )
}));

import { getRoutesByDateRange } from '../services/RouteService';

describe('WarehouseView Component', () => {
    const mockProducts = [
        { id: '1', name: 'Product A', category: 'Office', price: 10, inStock: true, quantity: 50 },
        { id: '2', name: 'Product B', category: 'Electronics', price: 20, inStock: false, quantity: 0 }
    ];

    const mockRoutes = [
        {
            id: 'route-1',
            title: 'Route 1',
            destinations: [
                {
                    items: [
                        { productId: '1', name: 'Product A', quantity: 5, unit: 'pcs' }
                    ]
                }
            ],
            assignedTo: 'user-1' // Added assignedTo
        }
    ];

    beforeEach(() => {
        vi.clearAllMocks();
        // Setup default mocks
        (ProductService.getAll as any).mockResolvedValue(mockProducts);
        (getRoutesByDateRange as any).mockResolvedValue(mockRoutes);
    });

    it('displays Picking Manifest tab content (Aggregated)', async () => {
        render(<WarehouseView />);

        // Wait for dashboard to load
        await waitFor(() => expect(screen.getByText('warehouse.title', { exact: false })).toBeInTheDocument());

        // Click Picking Manifest Tab
        const pickingTab = screen.getByRole('button', { name: /warehouse.pickingManifest/i });
        fireEvent.click(pickingTab);

        // Wait for aggregated items to appear
        await waitFor(() => {
            expect(screen.getByText('Product A', { exact: false })).toBeInTheDocument();
        });

        // Check Aggregation Quantity (5)
        const qtyCells = screen.getAllByText('5');
        expect(qtyCells.some(cell => cell.className.includes('indigo-700'))).toBe(true);
    });

    it('displays Loading Plan tab content', async () => {
        const mockUsers = [{ id: 'user-1', name: 'Driver Bob', role: 'EMPLOYEE', email: 'e@e.com' }];
        // @ts-ignore
        render(<WarehouseView users={mockUsers} />);

        // Wait for initial load
        await waitFor(() => expect(screen.getByText('warehouse.title')).toBeInTheDocument());

        const loadTab = screen.getByText('warehouse.loadingPlan');
        fireEvent.click(loadTab);

        // Check for specific route title "Route 1"
        await waitFor(() => {
            // Check if we accidentally see the "No routes" message
            const noRoutes = screen.queryByText(/warehouse.noRoutes/i);
            if (noRoutes) console.log('Found "No Routes" message');
            expect(noRoutes).not.toBeInTheDocument();

            expect(screen.getByText('Route 1')).toBeInTheDocument();
        }, { timeout: 3000 });
    });

    it('displays Inventory tab content', async () => {
        render(<WarehouseView />);

        // Wait for initial load
        await waitFor(() => expect(screen.getByText('warehouse.title')).toBeInTheDocument());

        // Click Inventory Tab
        const invTab = screen.getByText('warehouse.inventory');
        fireEvent.click(invTab);

        await waitFor(() => {
            expect(screen.getAllByText('Product A')[0]).toBeInTheDocument();
            expect(screen.getByText('50')).toBeInTheDocument();
        });
    });
});
