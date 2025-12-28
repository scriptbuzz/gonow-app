import React, { useState } from 'react';
import { ref, deleteObject } from 'firebase/storage';
import { storage } from '../services/firebase';
import { DeliveryDestination } from '../types';

interface UseCameraManagerProps {
    destinations: DeliveryDestination[];
    setDestinations: React.Dispatch<React.SetStateAction<DeliveryDestination[]>>;
    onAlert?: (title: string, message: string, variant?: any) => void;
    onConfirm: (title: string, message: string, onConfirm: () => void, variant?: any, confirmLabel?: string) => void;
    t: (key: string, options?: any) => string;
}

export const useCameraManager = ({
    destinations,
    setDestinations,
    onAlert,
    onConfirm,
    t
}: UseCameraManagerProps) => {
    const [showCamera, setShowCamera] = useState(false);
    const [activeDestinationId, setActiveDestinationId] = useState<string | null>(null);
    const [pendingUploads, setPendingUploads] = useState<Record<string, { blob: Blob, previewUrl: string }[]>>({});
    const [isUploading, setIsUploading] = useState(false);

    const handleCameraOpen = (destId: string, blockUploads: boolean) => {
        setActiveDestinationId(destId);
        if (blockUploads) {
            onAlert?.('Uploads Disabled', 'Storage Limit Reached. Uploads are currently disabled by Administrator.', 'warning');
            return;
        }

        const dest = destinations.find(d => d.id === destId);
        const currentCount = (dest?.photos?.length || 0) + (pendingUploads[destId]?.length || 0);
        if (currentCount >= 3) {
            onAlert?.('Limit Reached', 'Maximum 3 photos per stop.', 'warning');
            return;
        }
        setShowCamera(true);
    };

    const handleCameraCapture = (blobs: Blob[]) => {
        if (!activeDestinationId) return;
        const newUploads = blobs.map(b => ({
            blob: b,
            previewUrl: URL.createObjectURL(b)
        }));
        setPendingUploads(prev => ({
            ...prev,
            [activeDestinationId]: [...(prev[activeDestinationId] || []), ...newUploads]
        }));
    };

    const handleRemovePendingPhoto = (destId: string, index: number) => {
        onConfirm(
            t('routes.discardPhoto', 'Discard Photo'),
            t('routes.discardPhotoConfirm', 'Are you sure you want to discard this unsaved photo?'),
            () => {
                setPendingUploads(prev => {
                    const newPhotos = [...(prev[destId] || [])];
                    URL.revokeObjectURL(newPhotos[index].previewUrl);
                    newPhotos.splice(index, 1);
                    return { ...prev, [destId]: newPhotos };
                });
            },
            'warning',
            t('common.discard', 'Discard')
        );
    };

    const handleRemoveExistingPhoto = (destId: string, photoUrl: string) => {
        onConfirm(
            'Delete Photo',
            'Are you sure you want to permanently delete this photo?',
            async () => {
                try {
                    const fileRef = ref(storage, photoUrl);
                    await deleteObject(fileRef);
                } catch (error: any) {
                    if (error.code !== 'storage/object-not-found') {
                        console.error("Error deleting photo:", error);
                        onAlert?.('Error', "Failed to delete photo from server.", 'danger');
                        return;
                    }
                }

                setDestinations(prev => prev.map(d => {
                    if (d.id === destId && d.photos) {
                        return { ...d, photos: d.photos.filter(p => p !== photoUrl) };
                    }
                    return d;
                }));
            },
            'danger',
            'Delete'
        );
    };

    return {
        showCamera,
        setShowCamera,
        activeDestinationId,
        setActiveDestinationId,
        pendingUploads,
        setPendingUploads,
        isUploading,
        setIsUploading,
        handleCameraOpen,
        handleCameraCapture,
        handleRemovePendingPhoto,
        handleRemoveExistingPhoto
    };
};
