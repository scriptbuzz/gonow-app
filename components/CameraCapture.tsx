import React, { useState, useRef, useEffect } from 'react';
import { X, Camera, Zap, ZapOff, ZoomIn, ZoomOut, Check, Image as ImageIcon } from 'lucide-react';
import { watermarkImage } from '../services/imageUtils';
import { User } from '../types';
import { useTranslation } from 'react-i18next';

interface CameraCaptureProps {
    isOpen: boolean;
    onClose: () => void;
    onCapture: (blobs: Blob[]) => void;
    currentUser: User;
    gpsLocation?: { lat: number; lng: number };
    locationName?: string; // e.g. "Burger King"
    maxPhotos?: number; // Optional limit (default 3)
}

// Helper to check if zoom is supported
const supportsHardwareZoom = (stream: MediaStream | null): boolean => {
    if (!stream) return false;
    const track = stream.getVideoTracks()[0];
    const capabilities = track.getCapabilities();
    return 'zoom' in capabilities;
};

const CameraCapture: React.FC<CameraCaptureProps> = ({
    isOpen,
    onClose,
    onCapture,
    currentUser,
    gpsLocation,
    locationName,
    maxPhotos = 3
}) => {
    const { t } = useTranslation();
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [stream, setStream] = useState<MediaStream | null>(null);
    const [capturedImages, setCapturedImages] = useState<Blob[]>([]);
    const [previewUrls, setPreviewUrls] = useState<string[]>([]);
    const [hasPermission, setHasPermission] = useState<boolean | null>(null);
    const [torchEnabled, setTorchEnabled] = useState(false);
    const [zoom, setZoom] = useState(1);
    const [maxZoom, setMaxZoom] = useState(3); // Default to 3x for software zoom
    const [isHardwareZoom, setIsHardwareZoom] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Zoom Gesture State
    const [pinchStartDist, setPinchStartDist] = useState<number | null>(null);
    const [pinchStartZoom, setPinchStartZoom] = useState<number>(1);

    const streamRef = useRef<MediaStream | null>(null);

    // Initialize Camera
    useEffect(() => {
        if (isOpen) {
            startCamera();
        } else {
            stopCamera();
        }
        return () => {
            stopCamera();
        };
    }, [isOpen]);

    const startCamera = async () => {
        try {
            setError(null);
            const constraints = {
                video: {
                    facingMode: { ideal: 'environment' }, // Prefer back camera
                    width: { ideal: 1920 },
                    height: { ideal: 1080 },
                    zoom: true, // Request zoom capability
                }
            };

            const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
            setStream(mediaStream);
            streamRef.current = mediaStream;
            setHasPermission(true);

            if (videoRef.current) {
                videoRef.current.srcObject = mediaStream;
            }

            // Check capabilities
            const track = mediaStream.getVideoTracks()[0];
            const capabilities = track.getCapabilities();

            if ('zoom' in capabilities) {
                // @ts-ignore
                const cap = capabilities.zoom as { max: number, min: number };
                if (cap) {
                    setMaxZoom(cap.max || 3);
                    setIsHardwareZoom(true);
                }
            } else {
                // Fallback to software zoom limits
                setMaxZoom(3);
                setIsHardwareZoom(false);
            }

        } catch (err: any) {
            console.error("Camera Error:", err);
            setHasPermission(false);
            setError(t('camera.accessFailedMsg'));
        }
    };

    const stopCamera = () => {
        const activeStream = streamRef.current;
        if (activeStream) {
            activeStream.getTracks().forEach(track => {
                track.stop();
            });
            setStream(null);
            streamRef.current = null;
        }
        // Revoke preview URLs to free memory
        previewUrls.forEach(url => URL.revokeObjectURL(url));
        setPreviewUrls([]);
        setCapturedImages([]);
    };

    const handleCapture = async () => {
        if (!videoRef.current || !canvasRef.current) return;

        // Limit Check
        if (capturedImages.length >= maxPhotos) {
            return;
        }

        const video = videoRef.current;
        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');

        if (context) {
            // Set canvas size to match video resolution
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;

            // Draw frame
            context.drawImage(video, 0, 0, canvas.width, canvas.height);

            // Convert to Blob
            canvas.toBlob(async (blob) => {
                if (blob) {
                    try {
                        // Apply Watermark
                        const watermarkedBlob = await watermarkImage(blob, {
                            lat: gpsLocation?.lat,
                            lng: gpsLocation?.lng,
                            locationName: locationName,
                            userName: currentUser.name,
                            timestamp: new Date()
                        });

                        // Add to list
                        setCapturedImages(prev => [...prev, watermarkedBlob]);

                        // Create preview URL
                        const url = URL.createObjectURL(watermarkedBlob);
                        setPreviewUrls(prev => [...prev, url]);

                        // Haptic feedback if available via navigator.vibrate
                        if (navigator.vibrate) navigator.vibrate(50);

                    } catch (err) {
                        console.error("Watermarking failed", err);
                        setError(t('camera.watermarkError'));
                    }
                }
            }, 'image/jpeg');
        }
    };

    const applyZoom = (newZoom: number) => {
        // Clamp
        const clamped = Math.min(Math.max(newZoom, 1), maxZoom);
        setZoom(clamped);

        if (stream && isHardwareZoom) {
            const track = stream.getVideoTracks()[0];
            // @ts-ignore
            if (track.applyConstraints) {
                // @ts-ignore
                track.applyConstraints({ advanced: [{ zoom: clamped }] }).catch(err => console.log(err));
            }
        }
    };

    const handleZoomChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = parseFloat(e.target.value);
        applyZoom(val);
    };

    const handleTouchStart = (e: React.TouchEvent) => {
        if (e.touches.length === 2) {
            const dist = Math.hypot(
                e.touches[0].pageX - e.touches[1].pageX,
                e.touches[0].pageY - e.touches[1].pageY
            );
            setPinchStartDist(dist);
            setPinchStartZoom(zoom);
        }
    };

    const handleTouchMove = (e: React.TouchEvent) => {
        if (e.touches.length === 2 && pinchStartDist !== null) {
            const dist = Math.hypot(
                e.touches[0].pageX - e.touches[1].pageX,
                e.touches[0].pageY - e.touches[1].pageY
            );
            const scale = dist / pinchStartDist;
            applyZoom(pinchStartZoom * scale);
        }
    };

    const handleTouchEnd = () => {
        setPinchStartDist(null);
    };

    const toggleTorch = () => {
        if (stream) {
            const track = stream.getVideoTracks()[0];
            const newMode = !torchEnabled;
            // @ts-ignore
            track.applyConstraints({ advanced: [{ torch: newMode }] })
                .then(() => setTorchEnabled(newMode))
                .catch((e) => {
                    console.log("Torch check failed", e);
                });
        }
    };

    const handleDone = () => {
        onCapture(capturedImages);
        onClose();
    };

    const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            Array.from(e.target.files).forEach(async (file) => {
                try {
                    if (capturedImages.length >= maxPhotos) return; // Prevent loop

                    const watermarked = await watermarkImage(file as File, {
                        lat: gpsLocation?.lat,
                        lng: gpsLocation?.lng,
                        locationName: locationName,
                        userName: currentUser.name,
                        timestamp: new Date()
                    });
                    setCapturedImages(prev => {
                        if (prev.length >= maxPhotos) return prev;
                        return [...prev, watermarked];
                    });
                    setPreviewUrls(prev => {
                        if (prev.length >= maxPhotos) return prev;
                        return [...prev, URL.createObjectURL(watermarked)];
                    });
                } catch (err) {
                    console.error(err);
                }
            });
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[60] bg-black flex flex-col">
            {/* Header / Controls */}
            <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-start z-10 bg-gradient-to-b from-black/50 to-transparent">
                <button onClick={onClose} className="text-white p-2 rounded-full bg-black/20 backdrop-blur-md">
                    <X size={24} />
                </button>
                <div className="flex flex-col items-center gap-2">
                    <button
                        onClick={toggleTorch}
                        className={`p-2 rounded-full backdrop-blur-md transition-colors ${torchEnabled ? 'bg-yellow-400/80 text-black' : 'bg-black/20 text-white'}`}
                    >
                        {torchEnabled ? <Zap size={24} /> : <ZapOff size={24} />}
                    </button>
                </div>
            </div>


            {/* Main Viewfinder */}
            <div
                className="flex-1 relative flex items-center justify-center bg-black overflow-hidden touch-none"
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
            >
                {!stream && !error && (
                    <div className="text-white flex flex-col items-center animate-pulse">
                        <Camera size={48} className="mb-2" />
                        <span>{t('camera.starting')}</span>
                    </div>
                )}

                {error ? (
                    <div className="text-white flex flex-col items-center p-6 text-center max-w-sm">
                        <div className="bg-red-500/20 p-4 rounded-full mb-4 text-red-400">
                            <Camera size={32} />
                        </div>
                        <h3 className="text-lg font-bold mb-2">{t('camera.accessFailed')}</h3>
                        <p className="text-gray-400 mb-6">{error}</p>

                        <label className="bg-white text-black px-6 py-3 rounded-full font-medium cursor-pointer flex items-center gap-2 hover:bg-gray-100 transition-colors">
                            <ImageIcon size={20} /> {t('camera.uploadGallery')}
                            <input
                                type="file"
                                accept="image/*"
                                capture="environment"
                                onChange={handleFileInput}
                                className="hidden"
                                multiple
                            />
                        </label>
                    </div>
                ) : (
                    <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-100"
                        style={{ transform: !isHardwareZoom ? `scale(${zoom})` : 'none' }}
                    />
                )}

                {/* Helper Canvas for Screenshot (Hidden) */}
                <canvas ref={canvasRef} className="hidden" />

                {/* Captured Previews Overlay */}
                {previewUrls.length > 0 && (
                    <div className="absolute bottom-32 left-0 right-0 px-4 flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                        {previewUrls.map((url, idx) => (
                            <div key={idx} className="relative shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 border-white/50 shadow-lg">
                                <img src={url} className="w-full h-full object-cover" alt="Captured" />
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Footer Controls */}
            <div className="bg-black/80 backdrop-blur-sm flex flex-col justify-end pb-6 pt-4 px-8 transition-all relative">



                {/* Zoom Slider - Always Show */}
                {stream && (
                    <div className="flex items-center gap-4 mb-4 px-4 text-white">
                        <ZoomOut size={16} />
                        <input
                            type="range"
                            min="1"
                            max={maxZoom}
                            step="0.1"
                            value={zoom}
                            onChange={handleZoomChange}
                            className="flex-1 accent-indigo-500 h-1 bg-white/20 rounded-lg appearance-none cursor-pointer"
                        />
                        <ZoomIn size={16} />
                    </div>
                )}

                <div className="flex items-center justify-between mt-2">
                    {/* Secondary Action: Upload */}
                    <label className={`flex flex-col items-center gap-1 p-2 rounded-xl text-white/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer ${capturedImages.length >= maxPhotos ? 'opacity-30 pointer-events-none' : ''}`}>
                        <div className="p-2 rounded-full bg-white/10">
                            <ImageIcon size={20} />
                        </div>
                        <span className="text-[10px]">{t('login.gallery')}</span>
                        <input
                            type="file"
                            accept="image/*"
                            onChange={handleFileInput}
                            className="hidden"
                            multiple
                            disabled={capturedImages.length >= maxPhotos}
                        />
                    </label>

                    {/* Shutter Button */}
                    <div className="relative">
                        <button
                            onClick={handleCapture}
                            disabled={!!error || capturedImages.length >= maxPhotos}
                            aria-label="Capture Photo"
                            className={`w-20 h-20 rounded-full border-4 transition-all duration-300 flex items-center justify-center shadow-lg
                                ${capturedImages.length >= maxPhotos
                                    ? 'border-gray-600 bg-gray-600/20 opacity-50 scale-90'
                                    : 'border-white bg-white/20 hover:bg-white/30 active:scale-95 hover:shadow-white/20'
                                }`}
                        >
                            <div className={`w-16 h-16 rounded-full transition-all duration-300 ${capturedImages.length >= maxPhotos ? 'bg-gray-500' : 'bg-white'}`} />
                        </button>
                    </div>

                    {/* Done Button */}
                    <button
                        onClick={handleDone}
                        disabled={capturedImages.length === 0}
                        aria-label="Save and Exit"
                        className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-all duration-300
                            ${capturedImages.length > 0
                                ? 'text-green-400 hover:text-green-300 hover:bg-white/10'
                                : 'text-white/30 cursor-not-allowed'}`}
                    >
                        <div className={`p-3 rounded-full transition-all duration-500 ${capturedImages.length >= maxPhotos ? 'bg-green-500 text-white animate-pulse shadow-green-500/50 shadow-lg' : 'bg-white/10'}`}>
                            <Check size={24} />
                        </div>
                        <span className="text-[10px]">{t('camera.saveExit')}</span>
                    </button>
                </div>

                {/* Status Badge - Moved to Bottom (Below Capture Button) */}
                <div className="h-8 flex justify-center items-center mt-4">
                    {capturedImages.length > 0 && (
                        <span className={`px-4 py-1.5 rounded-full text-sm font-medium backdrop-blur-md border shadow-lg transition-all duration-300
                            ${capturedImages.length >= maxPhotos
                                ? 'bg-green-500 text-white border-green-400 scale-110'
                                : 'bg-white/10 text-white border-white/5'}`}>
                            {capturedImages.length < maxPhotos && t('camera.capturedStatus', { current: capturedImages.length, max: maxPhotos })}
                            {capturedImages.length >= maxPhotos && t('camera.allCaptured')}
                        </span>
                    )}
                </div>
            </div>
        </div >
    );
};

export default CameraCapture;
