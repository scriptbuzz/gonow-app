import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import RouteModal from '../components/RouteModal';
import { Role, Status } from '../types';

// Mock Firebase
vi.mock('../services/firebase', () => ({
    storage: {},
    auth: { languageCode: 'en' },
    db: {},
    default: {}
}));

// Mock Firebase Storage functions
vi.mock('firebase/storage', () => ({
    ref: vi.fn(),
    uploadBytes: vi.fn(),
    getDownloadURL: vi.fn()
}));

// Mock RouteService (used for delivery config)
vi.mock('../services/RouteService', () => ({
    getDeliveryConfig: vi.fn().mockResolvedValue({
        warehouseLocation: { coordinates: { lat: 1, lng: 1 } }
    }),
    getNextRouteId: vi.fn().mockResolvedValue(100)
}));

// Mock react-i18next
vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (str: string) => {
            // Simple translation map for critical keys, or return key
            const map: Record<string, string> = {
                'routes.createNew': 'Create New Delivery Route',
                'routes.title': 'Delivery Route Title',
                'routes.titlePlaceholder': 'e.g., Morning Delivery Run',
                'routes.description': 'Description',
                'routes.descriptionPlaceholder': 'General instructions for the delivery run...',
                'routes.assignee': 'Delivery Manager',
                'routes.save': 'Save',
                'routes.create': 'Create Delivery Route',
                'common.cancel': 'Cancel'
            };
            return map[str] || str;
        },
    }),
}));

const mockUser = {
    id: 'user1',
    name: 'John Doe',
    email: 'john@example.com',
    role: Role.MANAGER
};

const mockUsers = [mockUser];

const mockCustomer = {
    id: 'cust1',
    name: 'Test Customer',
    color: 'red'
};

const mockCustomers = [mockCustomer];

describe('RouteModal', () => {
    const onSaveMock = vi.fn();
    const onCloseMock = vi.fn();
    const onConfirmMock = vi.fn();

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders create new route form correctly', () => {
        render(
            <RouteModal
                isOpen={true}
                onClose={onCloseMock}
                onSave={onSaveMock}
                onConfirm={onConfirmMock}
                users={mockUsers}
                customers={mockCustomers}
                currentUser={mockUser}
            />
        );

        expect(screen.getByText('Create New Delivery Route')).toBeInTheDocument();
        expect(screen.getByText('Delivery Route Title')).toBeInTheDocument();
        expect(screen.getByText('Delivery Manager')).toBeInTheDocument();
    });

    it('validates and submits form data', async () => {
        render(
            <RouteModal
                isOpen={true}
                onClose={onCloseMock}
                onSave={onSaveMock}
                onConfirm={onConfirmMock}
                users={mockUsers}
                customers={mockCustomers}
                currentUser={mockUser}
            />
        );

        // Verify Title is Read-Only and has correct placeholder
        const titleInput = screen.getByPlaceholderText('(Auto-generated upon save)');
        expect(titleInput).toBeDisabled();

        // Fill Description
        const descInput = screen.getByPlaceholderText('General instructions for the delivery run...'); // Placeholder
        fireEvent.change(descInput, { target: { value: 'Deliver safely' } });

        // Click Create
        const createButton = screen.getByText('Create Delivery Route');
        fireEvent.click(createButton);

        await waitFor(() => {
            expect(onSaveMock).toHaveBeenCalledWith(expect.objectContaining({
                title: expect.stringMatching(/./), // Title is auto-generated
                description: 'Deliver safely',
                status: Status.PENDING,
                assignedTo: mockUser.id // Defaults to current user
            }));
        });
    });

    it('does not render when isOpen is false', () => {
        render(
            <RouteModal
                isOpen={false}
                onClose={onCloseMock}
                onSave={onSaveMock}
                onConfirm={onConfirmMock}
                users={mockUsers}
                customers={mockCustomers}
                currentUser={mockUser}
            />
        );
        expect(screen.queryByText('Create New Delivery Route')).not.toBeInTheDocument();
    });
});
