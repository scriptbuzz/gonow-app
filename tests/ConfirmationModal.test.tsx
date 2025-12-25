import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ConfirmationModal from '../components/ConfirmationModal';
import React from 'react';

describe('ConfirmationModal', () => {
    let mockOnClose: any;
    let mockOnConfirm: any;
    let defaultProps: any;

    beforeEach(() => {
        mockOnClose = vi.fn();
        mockOnConfirm = vi.fn();
        defaultProps = {
            isOpen: true,
            onClose: mockOnClose,
            onConfirm: mockOnConfirm,
            title: 'Test Title',
            message: 'Test Message',
        };
    });

    it('should not render when isOpen is false', () => {
        render(<ConfirmationModal {...defaultProps} isOpen={false} />);
        expect(screen.queryByText('Test Title')).not.toBeInTheDocument();
    });

    it('should render correct title and message', () => {
        render(<ConfirmationModal {...defaultProps} />);
        expect(screen.getByText('Test Title')).toBeInTheDocument();
        expect(screen.getByText('Test Message')).toBeInTheDocument();
    });

    it('should call onConfirm (and onClose by default wrapper logic) when confirm clicked', () => {
        render(<ConfirmationModal {...defaultProps} />);
        const confirmBtn = screen.getByText('Confirm');
        fireEvent.click(confirmBtn);

        expect(mockOnConfirm).toHaveBeenCalled();
        expect(mockOnClose).toHaveBeenCalled(); // Because component does onClick={() => { onConfirm(); onClose(); }}
    });

    it('should call onClose when cancel clicked', () => {
        render(<ConfirmationModal {...defaultProps} />);
        const cancelBtn = screen.getByText('Cancel');
        fireEvent.click(cancelBtn);

        expect(mockOnClose).toHaveBeenCalled();
        expect(mockOnConfirm).not.toHaveBeenCalled();
    });

    it('should render custom labels', () => {
        render(<ConfirmationModal {...defaultProps} confirmLabel="Yes" cancelLabel="No" />);
        expect(screen.getByText('Yes')).toBeInTheDocument();
        expect(screen.getByText('No')).toBeInTheDocument();
    });

    it('should hide cancel button if showCancel is false', () => {
        render(<ConfirmationModal {...defaultProps} showCancel={false} />);
        expect(screen.queryByText('Cancel')).not.toBeInTheDocument();
    });

    it('should render variant styles (smoke test for classes)', () => {
        const { rerender, container } = render(<ConfirmationModal {...defaultProps} variant="danger" />);
        // Look for danger specific class 'bg-red-600'
        expect(container.innerHTML).toContain('bg-red-600');

        rerender(<ConfirmationModal {...defaultProps} variant="success" />);
        expect(container.innerHTML).toContain('bg-green-600');
    });
});
