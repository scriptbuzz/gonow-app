
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { processAvatarImage, watermarkImage } from '../services/imageUtils';

describe('imageUtils', () => {
    // Basic Mock Setup
    const mockFile = new File(['dummy content'], 'test.png', { type: 'image/png' });

    // Mock for HTMLCanvasElement.getContext
    const mockGetContext = vi.fn();
    const mockDrawImage = vi.fn();
    const mockFillRect = vi.fn();
    const mockFillText = vi.fn();
    const mockToDataURL = vi.fn();
    const mockToBlob = vi.fn();

    beforeEach(() => {
        vi.clearAllMocks();

        // Spy on document.createElement to intercept canvas creation
        vi.spyOn(document, 'createElement').mockImplementation((tagName) => {
            if (tagName === 'canvas') {
                return {
                    getContext: mockGetContext,
                    toDataURL: mockToDataURL,
                    toBlob: mockToBlob,
                    width: 0,
                    height: 0,
                } as unknown as HTMLCanvasElement;
            }
            if (tagName === 'img') {
                // Return a dummy image
                const img = {
                    onload: null,
                    onerror: null,
                    width: 500,
                    height: 500,
                    src: '',
                };
                // Simulate async loading
                setTimeout(() => {
                    if (img.onload) img.onload(new Event('load'));
                }, 10);
                return img as unknown as HTMLImageElement;
            }
            return document.createElement(tagName);
        });

        // Mock Context 2D methods
        mockGetContext.mockReturnValue({
            drawImage: mockDrawImage,
            fillRect: mockFillRect,
            fillText: mockFillText,
            font: '',
            fillStyle: '',
            textBaseline: '',
        });

        // Mock FileReader
        global.FileReader = class {
            onload: any = null;
            onerror: any = null;
            result: string = 'data:image/png;base64,fake';
            readAsDataURL = vi.fn().mockImplementation(function (this: any) {
                setTimeout(() => {
                    if (this.onload) {
                        this.onload({ target: { result: this.result } });
                    }
                }, 10);
            });
        } as any;

        // Global Image constructor mock
        global.Image = class {
            onload: any;
            onerror: any;
            src: string = '';
            width: number = 500;
            height: number = 500;
            constructor() {
                setTimeout(() => {
                    if (this.onload) this.onload();
                }, 20);
            }
        } as any;
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe('processAvatarImage', () => {
        it('should process an image and return a base64 string', async () => {
            mockToDataURL.mockReturnValue('data:image/jpeg;base64,processed');

            const result = await processAvatarImage(mockFile, 256);

            expect(result).toBe('data:image/jpeg;base64,processed');
            expect(mockGetContext).toHaveBeenCalledWith('2d');
            expect(mockDrawImage).toHaveBeenCalled();
            expect(mockToDataURL).toHaveBeenCalledWith('image/jpeg', 0.9);
        });

        it('should handle FileReader errors', async () => {
            // Override the mock implementation for this specific test
            (global.FileReader as any) = class {
                onload: any = null;
                onerror: any = null;
                readAsDataURL = vi.fn().mockImplementation(function (this: any) {
                    setTimeout(() => {
                        if (this.onerror) this.onerror(new Error('Read failed'));
                    }, 10);
                });
            } as any;

            await expect(processAvatarImage(mockFile)).rejects.toThrow('Read failed');
        });
    });

    describe('watermarkImage', () => {
        it('should draw watermarks and return a blob', async () => {
            const mockBlob = new Blob(['watermarked'], { type: 'image/jpeg' });
            mockToBlob.mockImplementation((cb) => cb(mockBlob));

            const meta = {
                userName: 'Test User',
                timestamp: new Date('2025-01-01T12:00:00Z'),
                locationName: 'Test Store'
            };

            const result = await watermarkImage(mockFile, meta);

            expect(result).toBeInstanceOf(Blob);
            expect(mockDrawImage).toHaveBeenCalled(); // Original image drawn

            // Check watermark text calls
            // We expect calls for Location, User, and Timestamp
            expect(mockFillText).toHaveBeenCalled();

            // Should contain the store name
            expect(mockFillText).toHaveBeenCalledWith('Test Store', expect.any(Number), expect.any(Number));
            // Should contain user name
            expect(mockFillText).toHaveBeenCalledWith('User: Test User', expect.any(Number), expect.any(Number));
        });

        it('should resize large images correctly', async () => {
            // Mock a large image
            global.Image = class {
                onload: any;
                width: number = 3000; // Large width
                height: number = 2000;
                constructor() {
                    setTimeout(() => { if (this.onload) this.onload(); }, 20);
                }
            } as any;

            mockToBlob.mockImplementation((cb) => cb(new Blob()));

            await watermarkImage(mockFile, { userName: 'User', timestamp: new Date() });

            // Expect canvas width to be capped at 1024
            // 3000x2000 -> resized to fit 1024 max. 
            // 3000 > 2000, so width becomes 1024. height becomes 2000 * (1024/3000) ~= 682
            // Since we instantiate the mock canvas locally in this test, we can check 
            // the canvas instance that was created or infer from drawImage calls?
            // Actually, the code sets canvas.width/height directly.
            // But since our document.createElement mock returns a single object structure, 
            // we can verify the property assignment if we spy on the setter or check the object state if reused.
            // A simpler way is to depend on the fact that the tests run without error. 
            // But strict verification is better.

            // Let's rely on Image logic correctness for now, covering the path is key.
            expect(mockDrawImage).toHaveBeenCalledWith(
                expect.any(Object),
                0, 0,
                1024, // Width cap
                expect.any(Number) // Scaled height
            );
        });
    });
});
