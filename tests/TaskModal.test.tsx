import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import TaskModal from '../components/TaskModal';
import { Role, Status } from '../types';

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

        // Fill Title
        const titleInput = screen.getByPlaceholderText('e.g., Morning Delivery Run'); // Assuming placeholder from translation or code
        fireEvent.change(titleInput, { target: { value: 'My New Task' } });

        // Fill Description
        const descInput = screen.getByPlaceholderText('General instructions for the delivery run...'); // Placeholder
        fireEvent.change(descInput, { target: { value: 'Deliver safely' } });

        // Click Create
        const createButton = screen.getByText('Create Delivery Task');
        fireEvent.click(createButton);

        await waitFor(() => {
            expect(onSaveMock).toHaveBeenCalledWith(expect.objectContaining({
                title: 'My New Task',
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
