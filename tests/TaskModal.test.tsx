import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import TaskModal from '../components/TaskModal';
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

// Mock TaskService (used for delivery config)
vi.mock('../services/TaskService', () => ({
    getDeliveryConfig: vi.fn().mockResolvedValue({
        warehouseLocation: { coordinates: { lat: 1, lng: 1 } }
    })
}));

// Mock react-i18next
vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (str: string) => {
            // Simple translation map for critical keys, or return key
            const map: Record<string, string> = {
                'tasks.createNew': 'Create New Delivery Task',
                'tasks.title': 'Delivery Task Title',
                'tasks.titlePlaceholder': 'e.g., Morning Delivery Run',
                'tasks.description': 'Description',
                'tasks.descriptionPlaceholder': 'General instructions for the delivery run...',
                'tasks.assignee': 'Delivery Manager',
                'tasks.save': 'Save',
                'tasks.create': 'Create Delivery Task',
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

const mockCategory = {
    id: 'cat1',
    name: 'Test Customer',
    color: 'red'
};

const mockCategories = [mockCategory];

describe('TaskModal', () => {
    const onSaveMock = vi.fn();
    const onCloseMock = vi.fn();
    const onConfirmMock = vi.fn();

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders create new task form correctly', () => {
        render(
            <TaskModal
                isOpen={true}
                onClose={onCloseMock}
                onSave={onSaveMock}
                onConfirm={onConfirmMock}
                users={mockUsers}
                categories={mockCategories}
                currentUser={mockUser}
            />
        );

        expect(screen.getByText('Create New Delivery Task')).toBeInTheDocument();
        expect(screen.getByText('Delivery Task Title')).toBeInTheDocument();
        expect(screen.getByText('Delivery Manager')).toBeInTheDocument();
    });

    it('validates and submits form data', async () => {
        render(
            <TaskModal
                isOpen={true}
                onClose={onCloseMock}
                onSave={onSaveMock}
                onConfirm={onConfirmMock}
                users={mockUsers}
                categories={mockCategories}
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
        const createButton = screen.getByText('Create Delivery Task');
        fireEvent.click(createButton);

        await waitFor(() => {
            expect(onSaveMock).toHaveBeenCalledWith(expect.objectContaining({
                title: '', // Title is empty as it is auto-generated
                description: 'Deliver safely',
                status: Status.PENDING,
                assigneeId: mockUser.id // Defaults to current user
            }));
        });
    });

    it('does not render when isOpen is false', () => {
        render(
            <TaskModal
                isOpen={false}
                onClose={onCloseMock}
                onSave={onSaveMock}
                onConfirm={onConfirmMock}
                users={mockUsers}
                categories={mockCategories}
                currentUser={mockUser}
            />
        );
        expect(screen.queryByText('Create New Delivery Task')).not.toBeInTheDocument();
    });
});
