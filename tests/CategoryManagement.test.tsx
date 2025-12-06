import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import CategoryManagement from '../components/CategoryManagement';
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
                'customerManagement.form.name': 'Customer Name *'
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

const mockCategories = [
    { id: '1', name: 'Alpha Corp', color: 'blue', address: '123 Main St' },
    { id: '2', name: 'Beta Ltd', color: 'red', address: '456 Oak Ave' },
];

describe('CategoryManagement', () => {
    const onAddMock = vi.fn();
    const onUpdateMock = vi.fn();
    const onDeleteMock = vi.fn();
    const onCreateTaskMock = vi.fn();

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders category list', () => {
        render(
            <CategoryManagement
                categories={mockCategories}
                currentUser={mockUser}
                onAdd={onAddMock}
                onUpdate={onUpdateMock}
                onDelete={onDeleteMock}
                onCreateTask={onCreateTaskMock}
            />
        );

        expect(screen.getByText('Alpha Corp')).toBeInTheDocument();
        expect(screen.getByText('Beta Ltd')).toBeInTheDocument();
    });

    it('filters categories by search term', () => {
        render(
            <CategoryManagement
                categories={mockCategories}
                currentUser={mockUser}
                onAdd={onAddMock}
                onUpdate={onUpdateMock}
                onDelete={onDeleteMock}
                onCreateTask={onCreateTaskMock}
            />
        );

        const searchInput = screen.getByPlaceholderText('Search customers...');
        fireEvent.change(searchInput, { target: { value: 'Alpha' } });

        expect(screen.getByText('Alpha Corp')).toBeInTheDocument();
        expect(screen.queryByText('Beta Ltd')).not.toBeInTheDocument();
    });

    it('opens add modal when button is clicked', () => {
        render(
            <CategoryManagement
                categories={mockCategories}
                currentUser={mockUser}
                onAdd={onAddMock}
                onUpdate={onUpdateMock}
                onDelete={onDeleteMock}
                onCreateTask={onCreateTaskMock}
            />
        );

        // Click the exact button
        const addButton = screen.getByText('Add New Customer');
        fireEvent.click(addButton);

        // Check for modal content
        expect(screen.getByText('Customer Name *')).toBeInTheDocument();
    });
});
