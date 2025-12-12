
import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import CameraCapture from '../components/CameraCapture';
import * as imageUtils from '../services/imageUtils';

// Mock dependencies
vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string, options?: any) => {
            if (key === 'camera.capturedStatus') return `Captured ${options.current} of ${options.max}`;
            return key;
        },
    }),
}));

vi.mock('../services/imageUtils', () => ({
    watermarkImage: vi.fn(),
}));

// Mock URL APIs
global.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
global.URL.revokeObjectURL = vi.fn();

describe('CameraCapture', () => {
    const mockOnClose = vi.fn();
    const mockOnCapture = vi.fn();
    const mockCurrentUser = {
        name: 'Test User',
        email: 'test@example.com',
        role: 'employee' as const,
    };

    let mockTrack: any;
    let mockStream: any;

    beforeEach(() => {
        vi.clearAllMocks();

        mockTrack = {
            stop: vi.fn(),
            getCapabilities: vi.fn(() => ({ zoom: { min: 1, max: 3 } })),
            applyConstraints: vi.fn().mockResolvedValue(undefined),
        };

        mockStream = {
            getVideoTracks: () => [mockTrack],
            getTracks: () => [mockTrack],
        };

        // Mock navigator.mediaDevices
        Object.defineProperty(global.navigator, 'mediaDevices', {
            value: {
                getUserMedia: vi.fn().mockResolvedValue(mockStream),
            },
            writable: true,
        });

        // Mock HTMLVideoElement methods and properties
        Object.defineProperties(HTMLVideoElement.prototype, {
            play: {
                writable: true,
                value: vi.fn().mockResolvedValue(undefined),
            },
            srcObject: {
                writable: true,
                value: null,
            },
            videoWidth: {
                get: () => 1920,
            },
            videoHeight: {
                get: () => 1080,
            },
        });

        // Mock HTMLCanvasElement
        Object.defineProperties(HTMLCanvasElement.prototype, {
            getContext: {
                writable: true,
                value: vi.fn(() => ({
                    drawImage: vi.fn(),
                })),
            },
            toBlob: {
                writable: true,
                value: vi.fn((cb: any) => cb(new Blob(['test'], { type: 'image/jpeg' }))),
            },
        });
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('should not render when isOpen is false', () => {
        render(
            <CameraCapture
                isOpen={false}
                onClose={mockOnClose}
                onCapture={mockOnCapture}
                currentUser={mockCurrentUser}
            />
        );
        expect(screen.queryByText('camera.starting')).not.toBeInTheDocument();
    });

    it('should initialize camera when opened', async () => {
        render(
            <CameraCapture
                isOpen={true}
                onClose={mockOnClose}
                onCapture={mockOnCapture}
                currentUser={mockCurrentUser}
            />
        );

        expect(screen.getByText('camera.starting')).toBeInTheDocument();

        await waitFor(() => {
            expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledWith(expect.objectContaining({
                video: expect.objectContaining({ facingMode: { ideal: 'environment' } })
            }));
        });
    });

    it('should handle camera permission error', async () => {
        const errorMsg = new Error('Permission denied');
        vi.spyOn(navigator.mediaDevices, 'getUserMedia').mockRejectedValueOnce(errorMsg);

        render(
            <CameraCapture
                isOpen={true}
                onClose={mockOnClose}
                onCapture={mockOnCapture}
                currentUser={mockCurrentUser}
            />
        );

        await waitFor(() => {
            expect(screen.getByText('camera.accessFailed')).toBeInTheDocument();
        });
    });

    it('should capture photo and apply limit', async () => {
        // Mock watermark mock return
        (imageUtils.watermarkImage as any).mockResolvedValue(new Blob(['watermarked'], { type: 'image/jpeg' }));

        render(
            <CameraCapture
                isOpen={true}
                onClose={mockOnClose}
                onCapture={mockOnCapture}
                currentUser={mockCurrentUser}
                maxPhotos={2} // Set small limit
            />
        );

        await waitFor(() => expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalled());

        const shutterBtn = screen.getByLabelText('Capture Photo');

        // Capture 1st photo
        await act(async () => {
            fireEvent.click(shutterBtn);
        });

        await waitFor(() => {
            expect(imageUtils.watermarkImage).toHaveBeenCalledTimes(1);
            expect(screen.getByText('Captured 1 of 2')).toBeInTheDocument();
        });

        // Capture 2nd photo
        await act(async () => {
            fireEvent.click(shutterBtn);
        });

        await waitFor(() => {
            expect(imageUtils.watermarkImage).toHaveBeenCalledTimes(2);
            expect(screen.getByText('camera.allCaptured')).toBeInTheDocument();
        });

        // Try 3rd capture - should be disabled
        expect(shutterBtn).toBeDisabled();
        fireEvent.click(shutterBtn);

        // Count should stay 2
        expect(imageUtils.watermarkImage).toHaveBeenCalledTimes(2);
    });

    it('should close camera and return blobs on Done', async () => {
        (imageUtils.watermarkImage as any).mockResolvedValue(new Blob(['watermarked'], { type: 'image/jpeg' }));

        const { unmount } = render(
            <CameraCapture
                isOpen={true}
                onClose={mockOnClose}
                onCapture={mockOnCapture}
                currentUser={mockCurrentUser}
            />
        );

        await waitFor(() => expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalled());

        // Capture one
        const shutterBtn = screen.getByLabelText('Capture Photo');
        await act(async () => {
            fireEvent.click(shutterBtn);
        });

        await waitFor(() => expect(imageUtils.watermarkImage).toHaveBeenCalled());

        // Click Done
        const doneBtn = screen.getByLabelText('Save and Exit');
        expect(doneBtn).toBeEnabled();

        fireEvent.click(doneBtn);

        expect(mockOnCapture).toHaveBeenCalledWith(expect.arrayContaining([expect.any(Blob)]));
        expect(mockOnClose).toHaveBeenCalled();

        unmount();
        expect(mockTrack.stop).toHaveBeenCalled(); // Cleanup check
    });

    it('should handle file upload from gallery', async () => {
        (imageUtils.watermarkImage as any).mockResolvedValue(new Blob(['watermarked'], { type: 'image/jpeg' }));

        render(
            <CameraCapture
                isOpen={true}
                onClose={mockOnClose}
                onCapture={mockOnCapture}
                currentUser={mockCurrentUser}
            />
        );

        await waitFor(() => expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalled());

        const file = new File(['dummy'], 'test.png', { type: 'image/png' });
        // Use the hidden file input inside the label
        // The accessible name is "Upload from Gallery"? 
        // Component: <span className="text-[10px]">{t('login.gallery')}</span> -> "Gallery"
        // But the LABEL wraps the input.
        // It has aria-label? No.
        // I can select by hidden input or by label text "Gallery" if visible.
        // The text is {t('login.gallery')}. I need to check my mock for that key.
        // My translation mock returns the key if not specific. default: `login.gallery`.

        // Let's rely on container querry or explicit test id, or verify via implementation detail (input[type=file]).
        // The component has TWO file inputs. One in error view, one in footer.
        // The footer one is visible when camera is running.
        // Footer input is inside a label with text "login.gallery".

        // Let's try to find input by selector
        const inputs = document.querySelectorAll('input[type="file"]');
        // Since error view is not shown, likely only footer input is present?
        // Wait, error view is conditional.
        // But render returns container.

        // Better: use fireEvent.change on the input.
        // Let's interact with the label? No, file input change event.

        // I'll grab the input associated with "login.gallery".
        const galleryText = screen.getByText('login.gallery');
        const label = galleryText.closest('label');
        const input = label?.querySelector('input[type="file"]');

        expect(input).toBeDefined();

        if (input) {
            await act(async () => {
                fireEvent.change(input, { target: { files: [file] } });
            });
        }

        await waitFor(() => {
            expect(imageUtils.watermarkImage).toHaveBeenCalled();
            expect(screen.getByText('Captured 1 of 3')).toBeInTheDocument();
        });
    });
});
