import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import EmployeePerformanceReport from '../components/reports/EmployeePerformanceReport';
import { Route, User, Role } from '../types';

// Mock Recharts
global.ResizeObserver = class ResizeObserver {
    observe() { }
    unobserve() { }
    disconnect() { }
};

// Mock Translation
vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (str: string) => str,
    }),
}));

const TEST_TENANT = 'test-tenant';

const mockUsers: User[] = [
    { id: 'u1', name: 'User 1', email: 'u1@test.com', role: Role.EMPLOYEE, tenantId: TEST_TENANT, searchKey: 'user 1', phoneNumber: '', password: '' },
    { id: 'u2', name: 'User 2', email: 'u2@test.com', role: Role.EMPLOYEE, tenantId: TEST_TENANT, searchKey: 'user 2', phoneNumber: '', password: '' },
];

const mockRoutes: Route[] = [
    {
        id: 't1',
        title: 'Task 1',
        dueDate: new Date().toISOString(),
        status: 'COMPLETED',
        assignedTo: 'u1',
        description: '',
        destinations: [],
        category: 'cat1',
        tenantId: TEST_TENANT
    } as any,
    {
        id: 't2',
        title: 'Task 2',
        dueDate: new Date().toISOString(),
        status: 'PENDING',
        assignedTo: 'u1',
        description: '',
        destinations: [],
        category: 'cat1',
        tenantId: TEST_TENANT
    } as any
];

describe('EmployeePerformanceReport', () => {
    it('renders and displays employee stats', () => {
        render(
            <EmployeePerformanceReport
                users={mockUsers}
                routes={mockRoutes}
                startDate={new Date(new Date().setDate(new Date().getDate() - 1))}
                endDate={new Date(new Date().setDate(new Date().getDate() + 1))}
            />
        );

        // User 1 appears in the Filter dropdown AND the table.
        const userElements = screen.getAllByText('User 1');
        expect(userElements.length).toBeGreaterThan(0);

        // Check for calculated stats within the table
        const table = screen.getByRole('table');

        // User 2 (in dropdown) but should not be in table (0 tasks)
        expect(within(table).queryByText('User 2')).not.toBeInTheDocument();

        // User 1 should be in the table
        expect(within(table).getByText('User 1')).toBeInTheDocument();
    });
});
