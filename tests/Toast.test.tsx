import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { Toast } from '../components/Toast';
import React from 'react';

describe('Toast Component', () => {

    // Timer Mocking
    vi.useFakeTimers();

    it('renders message', () => {
        render(<Toast message="Hello Toast" type="info" onClose={() => { }} />);
        expect(screen.getByText('Hello Toast')).toBeInTheDocument();
    });

    it('renders with correct styles for success', () => {
        const { container } = render(<Toast message="Success" type="success" onClose={() => { }} />);
        expect(container.firstChild).toHaveClass('bg-green-50');
    });

    it('renders with correct styles for error', () => {
        const { container } = render(<Toast message="Error" type="error" onClose={() => { }} />);
        expect(container.firstChild).toHaveClass('bg-red-50');
    });

    it('closes when close button is clicked', () => {
        const mockOnClose = vi.fn();
        render(<Toast message="Test" type="info" onClose={mockOnClose} />);

        const closeBtn = screen.getByRole('button');
        fireEvent.click(closeBtn);

        expect(mockOnClose).toHaveBeenCalledTimes(1);
    });

    it('auto-closes after duration match', () => {
        const mockOnClose = vi.fn();
        render(<Toast message="Timer" type="info" onClose={mockOnClose} duration={3000} />);

        // Fast forward
        act(() => {
            vi.advanceTimersByTime(3000);
        });

        expect(mockOnClose).toHaveBeenCalledTimes(1);
    });
});
