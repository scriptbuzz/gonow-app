import { functions } from './firebase';
import { httpsCallable } from 'firebase/functions';

// --- DATA TYPES (Shared with UI) ---
export type Industry = 'general' | 'auto' | 'pharma' | 'construction' | 'qameh';

export type City = 'Dubai, UAE' | 'Amman, Jordan' | 'Doha, Qatar' | 'Riyadh, KSA';

export interface SeedingOptions {
    industry: Industry;
    city: City;
    numCustomers: number;
    numProducts: number;
    numEmployees: number;
    daysBack: number;
    routesPerEmployee: number;
    customersPerRouteMax: number;
    warehouseLocation?: {
        name: string;
        lat: number;
        lng: number;
        geo: string;
    };
}

export const CITY_DEFAULTS: Record<City, { name: string, geo: string, lat: number, lng: number }> = {
    'Dubai, UAE': {
        name: 'Jebel Ali Logistics Center',
        geo: 'https://maps.google.com/?q=24.9857,55.0844',
        lat: 24.9857,
        lng: 55.0844
    },
    'Amman, Jordan': {
        name: 'Amman Distribution Hub',
        geo: 'https://maps.google.com/?q=31.9442,35.8856',
        lat: 31.9442,
        lng: 35.8856
    },
    'Doha, Qatar': {
        name: 'Doha Industrial Phase 1',
        geo: 'https://maps.google.com/?q=25.1956,51.4423',
        lat: 25.1956,
        lng: 51.4423
    },
    'Riyadh, KSA': {
        name: 'Riyadh Central Distribution',
        geo: 'https://maps.google.com/?q=24.7136,46.6753',
        lat: 24.7136,
        lng: 46.6753
    }
};

export const DEFAULT_SEEDING_OPTIONS: SeedingOptions = {
    industry: 'general',
    city: 'Amman, Jordan',
    numCustomers: 10,
    numProducts: 55,
    numEmployees: 5,
    daysBack: 510,
    routesPerEmployee: 1,
    customersPerRouteMax: 5,
    warehouseLocation: CITY_DEFAULTS['Amman, Jordan']
};

// --- CLIENT SERVICE ---

/**
 * Triggers the Server-Side Reseed Logic via Cloud Functions.
 * Now handles EVERYTHING (Auth Sync + Data Wipe + Data Generation) in one atomic operation.
 */
export const reseedData = async (
    onProgress: (msg: string) => void,
    options: SeedingOptions = DEFAULT_SEEDING_OPTIONS
) => {
    try {
        onProgress('Initializing Server-Side Reseed...');
        console.log("Calling 'reseedData' cloud function...");

        const reseedFn = httpsCallable(functions, 'reseedData', { timeout: 600000 });

        onProgress('Server is processing (this may take 1-2 minutes)...');

        const result = await reseedFn(options);
        const data = result.data as any;

        if (data.success) {
            onProgress(data.message || 'Reseed Complete!');
            return { success: true };
        } else {
            throw new Error('Unknown server response');
        }

    } catch (error: any) {
        console.error("Reseed Failed:", error);

        let msg = `Error: ${error.message}`;
        if (error.code) msg += ` (Code: ${error.code})`;
        if (error.details) msg += ` | Details: ${JSON.stringify(error.details)}`;

        onProgress(msg);
        throw error;
    }
};
