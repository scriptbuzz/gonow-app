import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import CustomerDeliveryVolumeReport from '../components/reports/CustomerDeliveryVolumeReport';
import { TaskCategory, Todo } from '../types';

// Mock Translation
vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (str: string) => {
            const map: Record<string, string> = {
                'reporting.none': 'None',
                'reporting.customerDeliveryVolumeTitle': 'Customer Delivery Volume',
                'reporting.customerDeliveryVolumeDesc': 'Description',
                'reporting.name': 'Name',
                'reporting.city': 'City',
                'reporting.region': 'Region',
                'reporting.totalDeliveries': 'Total Deliveries',
                'reporting.exportCSV': 'Export CSV',
                'reporting.noVisited': 'No data'
            };
            return map[str] || str;
        }
    }),
}));

// Mock Data
const mockCategories: TaskCategory[] = [
    { id: 'c1', name: 'Customer A', address: 'Addr 1', color: 'red', city: 'City A', region: 'Region 1' },
    { id: 'c2', name: 'Customer B', address: 'Addr 2', color: 'blue', city: 'City B', region: 'Region 1' },
    { id: 'c3', name: 'Customer C', address: 'Addr 3', color: 'green', city: 'City A', region: 'Region 2' },
];

const mockTodos: Todo[] = [
    {
        id: 't1',
        title: 'Task 1',
        description: '',
        status: 'completed',
        date: '2023-01-10T10:00:00Z',
        destinations: [
            {
                id: 'd1',
                customerId: 'c1',
                status: 'completed',
                isCompleted: true,
                completedAt: new Date('2023-01-10T12:00:00Z'), // Inside range
                addedAt: new Date()
            },
            {
                id: 'd2',
                customerId: 'c2',
                status: 'pending',
                isCompleted: false, // Not completed
                completedAt: undefined,
                addedAt: new Date()
            }
        ]
    } as any,
    {
        id: 't2',
        title: 'Task 2',
        description: '',
        status: 'completed',
        date: '2023-01-11T10:00:00Z',
        destinations: [
            {
                id: 'd3',
                customerId: 'c1',
                status: 'completed',
                isCompleted: true,
                completedAt: new Date('2023-01-11T14:00:00Z'), // Inside range
                addedAt: new Date()
            }
        ]
    } as any,
    {
        id: 't3',
        title: 'Task 3', // Outside Date Range
        description: '',
        status: 'completed',
        date: '2023-02-01T10:00:00Z',
        destinations: [
            {
                id: 'd4',
                customerId: 'c1',
                status: 'completed',
                isCompleted: true,
                completedAt: new Date('2023-02-15T14:00:00Z'), // Outside range (safe)
                addedAt: new Date()
            },
            {
                id: 'd5',
                customerId: 'c3',
                status: 'completed',
                isCompleted: true,
                completedAt: new Date('2023-01-05T14:00:00Z'), // Outside range (before)
                addedAt: new Date()
            }
        ]
    } as any
];

describe('CustomerDeliveryVolumeReport', () => {
    const startDate = new Date('2023-01-01T00:00:00Z');
    const endDate = new Date('2023-01-31T23:59:59Z');

    it('calculates statistics correctly within date range', () => {
        render(
            <CustomerDeliveryVolumeReport
                categories={mockCategories}
                todos={mockTodos}
                startDate={startDate}
                endDate={endDate}
            />
        );

        // Customer A: 2 deliveries inside range (d1, d3). d4 is outside.
        // Customer B: 0 deliveries (d2 is pending).
        // Customer C: 0 deliveries (d5 is before range).

        // Expect Customer A to be in the document
        expect(screen.getByText('Customer A')).toBeInTheDocument();

        // Find the row for Customer A
        // We look for the cell containing "Customer A" and traverse up to the row
        const customerNameCell = screen.getByText('Customer A');
        const rowA = customerNameCell.closest('tr');

        expect(rowA).not.toBeNull();
        if (rowA) {
            expect(rowA.textContent).toContain('2');
            expect(rowA.textContent).toContain('City A');
        }

        // Customer B SHOULD be visible (0 deliveries)
        expect(screen.getByText('Customer B')).toBeInTheDocument();
        const rowB = screen.getByText('Customer B').closest('tr');
        if (rowB) {
            expect(rowB.textContent).toContain('0');
        }

        // Customer C SHOULD be visible (1 delivery on Jan 5)
        expect(screen.getByText('Customer C')).toBeInTheDocument();
        const rowC = screen.getByText('Customer C').closest('tr');
        if (rowC) {
            expect(rowC.textContent).toContain('1');
        }
    });

    it('displays 0s for all customers when no deliveries match', () => {
        const emptyTodos: Todo[] = [];
        render(
            <CustomerDeliveryVolumeReport
                categories={mockCategories}
                todos={emptyTodos}
                startDate={startDate}
                endDate={endDate}
            />
        );
        // Should show all customers with 0
        expect(screen.getByText('Customer A')).toBeInTheDocument();
        expect(screen.getByText('Customer B')).toBeInTheDocument();
        expect(screen.getByText('Customer C')).toBeInTheDocument();

        // Should not show "No data" since we have customers
        expect(screen.queryByText('No data')).not.toBeInTheDocument();
    });
});
