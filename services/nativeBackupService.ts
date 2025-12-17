import { httpsCallable } from 'firebase/functions';
import { functions } from './firebase';

export interface NativeBackup {
    id: string;   // Timestamp ID e.g. "2025-12-16T10-30-00.000Z"
    path: string; // Internal GCS path e.g. "backups/2025-12-16T10-30-00.000Z/"
    date: string; // The raw date string from the ID
    size?: number; // Total size in bytes
}

export interface ManualExportResponse {
    operation: string;
    folder: string;
}

export const triggerManualBackup = async (): Promise<ManualExportResponse> => {
    const manualFirestoreExport = httpsCallable<void, ManualExportResponse>(functions, 'manualFirestoreExport');
    try {
        const result = await manualFirestoreExport();
        return result.data;
    } catch (error: any) {
        console.error("Manual export failed:", error);
        throw new Error(error.message || "Failed to trigger manual backup.");
    }
};

export const fetchNativeBackups = async (): Promise<NativeBackup[]> => {
    const getBackupList = httpsCallable<void, NativeBackup[]>(functions, 'getBackupList');
    try {
        const result = await getBackupList();
        return result.data;
    } catch (error: any) {
        console.error("List backups failed:", error);
        throw new Error(error.message || "Failed to list native backups.");
    }
};

export const deleteNativeBackup = async (path: string): Promise<void> => {
    const deleteBackupFunc = httpsCallable<{ path: string }, void>(functions, 'deleteNativeBackup');
    try {
        await deleteBackupFunc({ path });
    } catch (error: any) {
        console.error("Delete backup failed:", error);
        throw new Error(error.message || "Failed to delete native backup.");
    }
};
