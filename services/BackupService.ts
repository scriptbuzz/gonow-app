import { db, storage } from './firebase';
import { collection, getDocs, writeBatch, doc, Timestamp, setDoc, query, where } from 'firebase/firestore';
import { ref, uploadString, listAll, getDownloadURL, getMetadata, deleteObject, StorageReference } from 'firebase/storage';
import { User, Role } from '../types';

export interface BackupFile {
    name: string;
    path: string;
    timeCreated: string; // ISO string
    size: number; // bytes
    creator?: string;
}

const COLLECTIONS_TO_BACKUP = ['users', 'customers', 'routes', 'app_issues', 'config'];

// Helper to convert Firestore Timestamps to Serializable Strings (and manage other types)
const backupSerializer = (key: string, value: any) => {
    if (value && typeof value === 'object' && value.seconds !== undefined && value.nanoseconds !== undefined) {
        // It's likely a Firestore Timestamp (client-side object structure)
        return { __datatype__: 'timestamp', value: new Timestamp(value.seconds, value.nanoseconds).toDate().toISOString() };
    }
    return value;
};

// Helper to revive JSON back to Firestore Data (Timestamps)
const restoreReviver = (key: string, value: any) => {
    if (value && typeof value === 'object' && value.__datatype__ === 'timestamp') {
        return Timestamp.fromDate(new Date(value.value));
    }
    return value;
};

export const createBackup = async (currentUser: User): Promise<void> => {
    if (currentUser.role !== Role.ADMINISTRATOR && currentUser.role !== Role.MANAGER) {
        throw new Error("Unauthorized: Only Administrators and Managers can create backups.");
    }

    const backupData: Record<string, any[]> = {};
    let totalDocs = 0;

    // 1. Fetch data for this tenant only
    for (const colName of COLLECTIONS_TO_BACKUP) {
        if (colName === 'config') {
            // Config is stored as config/{tenantId}. We only want the doc for this tenant.
            const specDoc = await getDocs(query(collection(db, 'config'), where('__name__', '==', currentUser.tenantId)));
            backupData[colName] = specDoc.docs.map(doc => ({
                __docId__: doc.id,
                ...(doc.data() as any)
            }));
            totalDocs += specDoc.size;
            continue;
        }

        const q = query(collection(db, colName), where('tenantId', '==', currentUser.tenantId));
        const snapshot = await getDocs(q);
        backupData[colName] = snapshot.docs.map(doc => ({
            __docId__: doc.id,
            ...(doc.data() as any)
        }));
        totalDocs += snapshot.size;
    }

    const timestamp = new Date();
    const folderName = `backup_${timestamp.getFullYear()}-${(timestamp.getMonth() + 1).toString().padStart(2, '0')}-${timestamp.getDate().toString().padStart(2, '0')}_${timestamp.getHours().toString().padStart(2, '0')}${timestamp.getMinutes().toString().padStart(2, '0')}`;

    // Metadata block
    const finalJSON = {
        metadata: {
            version: '1.0',
            createdAt: timestamp.toISOString(),
            creator: currentUser.name || currentUser.email,
            totalDocuments: totalDocs
        },
        data: backupData
    };

    const jsonString = JSON.stringify(finalJSON, backupSerializer, 2);

    // 2. Upload to Storage (Tenant-scoped)
    // Path: tenants/{tenantId}/backups/{folderName}/data.json
    const filePath = `tenants/${currentUser.tenantId}/backups/${folderName}/data.json`;
    const storageRef = ref(storage, filePath);

    await uploadString(storageRef, jsonString, 'raw', { contentType: 'application/json' });
};

export const listBackups = async (tenantId: string): Promise<BackupFile[]> => {
    const backupsRef = ref(storage, `tenants/${tenantId}/backups`);
    const res = await listAll(backupsRef);

    // We expect folders (prefixes) like "backup_2023-..."
    const backups: BackupFile[] = [];

    for (const folderRef of res.prefixes) {
        // Look for data.json inside
        const fileRef = ref(storage, `${folderRef.fullPath}/data.json`);
        try {
            const metadata = await getMetadata(fileRef);
            backups.push({
                name: folderRef.name, // "backup_2025-..."
                path: fileRef.fullPath,
                timeCreated: metadata.timeCreated,
                size: metadata.size,
                // We could fetch the JSON to get the 'creator' but that's expensive.
                // We'll rely on the folder name or just metadata.
                // Or maybe we can store creator in custom metadata?
            });
        } catch (e) {
            // If data.json doesn't exist, it's a corrupt or empty backup folder
            console.warn(`Skipping incomplete backup folder: ${folderRef.name}`);
        }
    }

    // Sort by Date Descending
    return backups.sort((a, b) => new Date(b.timeCreated).getTime() - new Date(a.timeCreated).getTime());
};

export const restoreBackup = async (backupPath: string, currentUser: User): Promise<void> => {
    if (currentUser.role !== Role.ADMINISTRATOR && currentUser.role !== Role.MANAGER) {
        throw new Error("Unauthorized: Only Administrators and Managers can restore backups.");
    }

    // 1. Fetch JSON
    const fileRef = ref(storage, backupPath);
    const url = await getDownloadURL(fileRef);
    const response = await fetch(url);
    if (!response.ok) throw new Error("Failed to download backup file.");

    const text = await response.text();
    const backup = JSON.parse(text, restoreReviver);

    if (!backup.data) throw new Error("Invalid backup format.");

    // 2. Restore Collections
    // Note: We use batched writes. Max 500 ops per batch.

    for (const colName of Object.keys(backup.data)) {
        if (!COLLECTIONS_TO_BACKUP.includes(colName)) continue;

        const docs = backup.data[colName];
        const chunks = [];
        const BATCH_SIZE = 450; // Safe margin

        for (let i = 0; i < docs.length; i += BATCH_SIZE) {
            chunks.push(docs.slice(i, i + BATCH_SIZE));
        }

        for (const chunk of chunks) {
            const batch = writeBatch(db);
            chunk.forEach((docData: any) => {
                const docId = docData.__docId__;
                if (!docId) return;

                // Remove the special ID field
                const { __docId__, ...data } = docData;

                // Enforce tenantId on restoration
                if (colName !== 'config') {
                    data.tenantId = currentUser.tenantId;
                }

                const docRef = doc(db, colName, docId);
                batch.set(docRef, data);
            });
            await batch.commit();
        }
    }
};

export const deleteBackup = async (backupFolderPath: string, currentUser: User): Promise<void> => {
    if (currentUser.role !== Role.ADMINISTRATOR && currentUser.role !== Role.MANAGER) {
        throw new Error("Unauthorized: Only Administrators and Managers can delete backups.");
    }

    // backupFolderPath is like "backups/backup_2025..." (the folder, derived from listBackups logic)
    // We need to delete the file inside.
    // Actually listBackups returns the file path 'backups/.../data.json' in .path property?
    // Wait, listBackups logic: path: fileRef.fullPath.
    // So if the input is the file path...

    // Let's assume input is the file path: "backups/folder/data.json"
    // We want to delete the file and ideally the folder (Folders don't really exist in Storage, but if we delete the file, the "folder" disappears).

    const fileRef = ref(storage, backupFolderPath);
    await deleteObject(fileRef);
};
