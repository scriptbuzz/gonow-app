import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ProductManagement } from '../components/ProductManagement';
import { ProductService } from '../services/productService';
import React from 'react';

// Mock ProductService
vi.mock('../services/productService', () => ({
    ProductService: {
        getPaginated: vi.fn(),
        searchProducts: vi.fn(),
        add: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
        getAll: vi.fn(),
        getTotalCount: vi.fn().mockResolvedValue(10)
    }
}));

// Mock Translations
vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string, defaultVal: string) => defaultVal || key,
        i18n: { language: 'en' }
    })
}));

describe('ProductManagement Component', () => {
    const mockProducts = [
        { id: '1', name: 'Product A', category: 'Office', price: 10, inStock: true, quantity: 50, searchKey: 'product a' },
        { id: '2', name: 'Product B', category: 'Electronics', price: 20, inStock: false, quantity: 0, searchKey: 'product b' }
    ];

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders initial product list and load more button', async () => {
        // Mock getPaginated to return 20 items (indicating more exist)
        const longList = Array.from({ length: 20 }, (_, i) => ({ ...mockProducts[0], id: `p-${i}`, name: `Prod ${i}` }));

        (ProductService.getPaginated as any).mockResolvedValue({
            products: longList,
            lastVisible: { id: 'last-doc' }
        });

        render(<ProductManagement />);

        // Wait for loading to finish
        await waitFor(() => {
            expect(screen.getByText('Prod 0')).toBeInTheDocument();
        });

        // Check for Load More button
        expect(screen.getByText('Load More')).toBeInTheDocument();
    });

    it('handles Load More click', async () => {
        // First load
        (ProductService.getPaginated as any)
            .mockResolvedValueOnce({
                products: [mockProducts[0]],
                lastVisible: { id: 'doc-1' }
            })
            // Second load (Load More)
            .mockResolvedValueOnce({
                products: [mockProducts[1]],
                lastVisible: { id: 'doc-2' }
            });

        render(<ProductManagement />);

        // Wait for first item
        await waitFor(() => expect(screen.getByText('Product A')).toBeInTheDocument());

        // Click Load More
        // Note: For hasMore to be true, previous fetch must have returned 20 items. 
        // Let's adjust the first mock to return 20 to trigger button visibility.
        const page1 = Array.from({ length: 20 }, (_, i) => ({ ...mockProducts[0], id: `p1-${i}`, name: `Page1-${i}` }));
        (ProductService.getPaginated as any).mockReset();
        (ProductService.getPaginated as any)
            .mockResolvedValueOnce({ products: page1, lastVisible: { id: 'cursor-1' } })
            .mockResolvedValueOnce({ products: [mockProducts[1]], lastVisible: { id: 'cursor-2' } });

        // Re-render
        render(<ProductManagement />);
        debugger;
        await waitFor(() => expect(screen.getByText('Page1-0')).toBeInTheDocument());

        const loadMoreBtn = screen.getByText('Load More');
        fireEvent.click(loadMoreBtn);

        await waitFor(() => expect(ProductService.getPaginated).toHaveBeenCalledTimes(2));

        // Verify the second call received the cursor
        expect(ProductService.getPaginated).toHaveBeenLastCalledWith({ id: 'cursor-1' });
    });

    it('switches to Search Mode when typing', async () => {
        (ProductService.getPaginated as any).mockResolvedValue({ products: [], lastVisible: null });
        (ProductService.searchProducts as any).mockResolvedValue([
            { id: 'search-1', name: 'Search Result', price: 5, category: 'Test', inStock: true }
        ]);

        render(<ProductManagement />);

        const searchInput = screen.getByPlaceholderText('products.search');

        // Type "Search"
        fireEvent.change(searchInput, { target: { value: 'Search' } });

        // Wait for Debounce (500ms)
        await waitFor(() => {
            expect(ProductService.searchProducts).toHaveBeenCalledWith('Search');
        }, { timeout: 1000 });

        // Verify result displayed
        expect(screen.getByText('Search Result')).toBeInTheDocument();

        // Verify Load More is NOT present (implied by hasMore=false in search mode)
        expect(screen.queryByText('Load More')).not.toBeInTheDocument();
    });

    it('filters client-side after loading', async () => {
        (ProductService.getPaginated as any).mockResolvedValue({
            products: mockProducts,
            lastVisible: null
        });

        render(<ProductManagement />);
        await waitFor(() => expect(screen.getByText('Product A')).toBeInTheDocument());

        // Default: Show both
        expect(screen.getByText('Product B')).toBeInTheDocument();

        // Filter: IN_STOCK only
        // Find select by text content? Or role? 
        // Using getByDisplayValue or finding the select
        const stockSelect = screen.getByTestId('stock-filter');
        fireEvent.change(stockSelect, { target: { value: 'IN_STOCK' } });

        // Now Product B (stock=false) should be gone
        await waitFor(() => {
            expect(screen.queryByText('Product B')).not.toBeInTheDocument();
            expect(screen.getByText('Product A')).toBeInTheDocument();
        });
    });
});
