import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import CustomerModal from '../components/CustomerModal';
import { Customer } from '../types';
import React from 'react';

// Mock Translations
vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string) => key
    })
}));

// Mock ConfirmationModal
vi.mock('../components/ConfirmationModal', () => ({
    default: ({ isOpen, onConfirm, onClose }: any) => isOpen ? (
        <div data-testid="confirmation-modal">
            <button onClick={onConfirm}>Confirm</button>
            <button onClick={onClose}>Close</button>
        </div>
    ) : null
}));

describe('CustomerModal', () => {
    const mockOnClose = vi.fn();
    const mockOnSave = vi.fn();

    beforeEach(() => {
        vi.clearAllMocks();
    });

    const mockCustomer: Customer = {
        id: '1',
        name: 'Test Customer',
        address: '123 Test St',
        city: 'Test City',
        color: 'blue',
        tenantId: 'test-tenant'
    };



    it('should not render when isOpen is false', () => {
        render(<CustomerModal isOpen={false} onClose={mockOnClose} onSave={mockOnSave} />);
        expect(screen.queryByText('customerManagement.addNew')).not.toBeInTheDocument();
    });

    it('should render correctly for new customer', () => {
        render(<CustomerModal isOpen={true} onClose={mockOnClose} onSave={mockOnSave} />);

        expect(screen.getByText('customerManagement.addNew')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('customerManagement.form.namePlaceholder')).toHaveValue('');
    });

    it('should render correctly for existing customer (Edit Mode)', () => {
        render(<CustomerModal isOpen={true} onClose={mockOnClose} onSave={mockOnSave} initialData={mockCustomer} />);

        expect(screen.getByText('customerManagement.editing')).toBeInTheDocument();
        expect(screen.getByDisplayValue('Test Customer')).toBeInTheDocument();
        expect(screen.getByDisplayValue('123 Test St')).toBeInTheDocument();
    });

    it('should submit form with valid data', () => {
        render(<CustomerModal isOpen={true} onClose={mockOnClose} onSave={mockOnSave} />);

        const nameInput = screen.getByPlaceholderText('customerManagement.form.namePlaceholder');
        fireEvent.change(nameInput, { target: { value: 'New Customer' } });

        const saveBtn = screen.getByText('customerManagement.addBtn');
        fireEvent.click(saveBtn);

        expect(mockOnSave).toHaveBeenCalledWith(expect.objectContaining({
            name: 'New Customer',
            color: 'blue'
        }));
        expect(mockOnClose).toHaveBeenCalled();
    });

    it('should NOT submit if name is empty', () => {
        render(<CustomerModal isOpen={true} onClose={mockOnClose} onSave={mockOnSave} />);

        const saveBtn = screen.getByText('customerManagement.addBtn');
        fireEvent.click(saveBtn);

        expect(mockOnSave).not.toHaveBeenCalled();
    });

    it('should show confirmation when closing with unsaved changes', () => {
        render(<CustomerModal isOpen={true} onClose={mockOnClose} onSave={mockOnSave} />);

        // Make a change
        const nameInput = screen.getByPlaceholderText('customerManagement.form.namePlaceholder');
        fireEvent.change(nameInput, { target: { value: 'Changed' } });

        // Try to close
        const cancelBtn = screen.getByText('common.cancel');
        fireEvent.click(cancelBtn);

        // Confirmation modal should appear
        expect(screen.getByTestId('confirmation-modal')).toBeInTheDocument();

        // Confirm discard
        const confirmBtn = screen.getByText('Confirm');
        fireEvent.click(confirmBtn);

        expect(mockOnClose).toHaveBeenCalled();
    });

    it('should close immediately if NO unsaved changes', () => {
        render(<CustomerModal isOpen={true} onClose={mockOnClose} onSave={mockOnSave} />);

        const cancelBtn = screen.getByText('common.cancel');
        fireEvent.click(cancelBtn);

        expect(screen.queryByTestId('confirmation-modal')).not.toBeInTheDocument();
        expect(mockOnClose).toHaveBeenCalled();
    });
});
