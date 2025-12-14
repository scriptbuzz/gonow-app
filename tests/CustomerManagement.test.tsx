import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import CustomerManagement from '../components/CustomerManagement';
import { Role } from '../types';

// Mock react-i18next
vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (str: string) => {
            const map: Record<string, string> = {
                'customerManagement.title': 'Manage Delivery',
                'customerManagement.addNew': 'Add New Customer',
                'customerManagement.addBtn': 'Add Customer',
                'customerManagement.searchPlaceholder': 'Search customers...',
                'customerManagement.noCustomers': 'No customers defined yet.',
                'customerManagement.onlyManagers': 'Only Managers can manage customers.',
                'customerManagement.form.name': 'Customer Name *',
                'customerManagement.viewMap': 'View Location on Map',
                'customerManagement.editTooltip': 'Edit',
                'customerManagement.deleteTooltip': 'Delete',
                'customerManagement.sort.nameAsc': 'Name (A-Z)',
                'customerManagement.sort.nameDesc': 'Name (Z-A)'
            };
            return map[str] || str;
        },
        i18n: { language: 'en' }
    }),
}));

const mockUser = {
    id: 'user1',
    name: 'Manager User',
    role: Role.MANAGER,
    email: 'manager@test.com'
};

const mockCustomers = [
    { id: '1', name: 'Alpha Corp', color: 'blue', address: '123 Main St' },
    { id: '2', name: 'Beta Ltd', color: 'red', address: '456 Oak Ave' },
];

describe('CustomerManagement', () => {
    const onAddMock = vi.fn();
    const onUpdateMock = vi.fn();
    const onDeleteMock = vi.fn();
    const onCreateRouteMock = vi.fn();

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders customer list', () => {
        render(
            <CustomerManagement
                customers={mockCustomers}
                currentUser={mockUser}
                onAdd={onAddMock}
                onUpdate={onUpdateMock}
                onDelete={onDeleteMock}
                onCreateRoute={onCreateRouteMock}
            />
        );

        expect(screen.getByText('Alpha Corp')).toBeInTheDocument();
        expect(screen.getByText('Beta Ltd')).toBeInTheDocument();
    });

    it('filters customers by search term', () => {
        render(
            <CustomerManagement
                customers={mockCustomers}
                currentUser={mockUser}
                onAdd={onAddMock}
                onUpdate={onUpdateMock}
                onDelete={onDeleteMock}
                onCreateRoute={onCreateRouteMock}
            />
        );

        const searchInput = screen.getByPlaceholderText('Search customers...');
        fireEvent.change(searchInput, { target: { value: 'Alpha' } });

        expect(screen.getByText('Alpha Corp')).toBeInTheDocument();
        expect(screen.queryByText('Beta Ltd')).not.toBeInTheDocument();
    });

    it('opens add modal when button is clicked', () => {
        render(
            <CustomerManagement
                customers={mockCustomers}
                currentUser={mockUser}
                onAdd={onAddMock}
                onUpdate={onUpdateMock}
                onDelete={onDeleteMock}
                onCreateRoute={onCreateRouteMock}
            />
        );

        // Click the exact button
        const addButton = screen.getAllByText('Add New Customer')[0];
        fireEvent.click(addButton);

        // Check for modal content
        expect(screen.getByText('Customer Name *')).toBeInTheDocument();
    });
});
