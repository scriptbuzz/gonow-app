import { Role as UserRole } from '../types';

export type PlanType = 'TRIAL' | 'PRO' | 'ENTERPRISE';
export type SubscriptionStatus = 'ACTIVE' | 'PAST_DUE' | 'CANCELED' | 'EXPIRED' | 'INCOMPLETE';

export type DistanceUnit = 'km' | 'mi';
export type WeightUnit = 'kg' | 'lb';
export type VolumeUnit = 'm3' | 'ft3';

export interface BrandingConfig {
    primaryColor: string;
    secondaryColor: string;
    logoUrl?: string;
    faviconUrl?: string;
}

export interface LogisticsUnits {
    distance: DistanceUnit;
    weight: WeightUnit;
    volume: VolumeUnit;
}

export interface OrganizationSettings {
    timezone: string;
    currency: string;
    language: string;
    dateFormat: string;
    units: LogisticsUnits;
}

export interface FeatureFlags {
    routeOptimization: boolean;
    apiAccess: boolean;
    whiteLabel: boolean;
    advancedReporting: boolean;
    multipleWarehouses: boolean;
}

export interface Organization {
    id: string;
    name: string;
    slug: string; // URL-friendly identifier
    taxId?: string;

    // Contact
    email?: string;
    phone?: string;
    address?: string;
    website?: string;

    // Configuration
    branding: BrandingConfig;
    settings: OrganizationSettings;
    features: FeatureFlags;
    subscription?: Subscription;

    // Metadata
    ownerId: string;
    createdAt: string; // ISO Date
    updatedAt: string; // ISO Date
}

export interface SubscriptionUsage {
    ordersCount: number;
    driversCount: number;
    storageUsedBytes: number;
    apiCallsCount: number;
}

export interface Subscription {
    tenantId: string;
    planId: PlanType;
    status: SubscriptionStatus;

    // Billing Period
    currentPeriodStart: string; // ISO Date
    currentPeriodEnd: string; // ISO Date

    // Limits
    trialEndsAt?: string; // ISO Date, null if not in trial
    cancelAtPeriodEnd: boolean;

    // Usage Tracking (reset monthly)
    usage: SubscriptionUsage;
}

export const PLAN_LIMITS: Record<PlanType, {
    maxDrivers: number;
    maxOrders: number;
    features: string[];
}> = {
    TRIAL: {
        maxDrivers: 5,
        maxOrders: 50,
        features: ['basic_dispatch', 'basic_reports']
    },
    PRO: {
        maxDrivers: 50,
        maxOrders: 5000,
        features: ['basic_dispatch', 'advanced_reports', 'route_optimization', 'api_access']
    },
    ENTERPRISE: {
        maxDrivers: 99999,
        maxOrders: 99999,
        features: ['all', 'white_labeling', 'sso', 'custom_integration', 'multiple_warehouses']
    }
};

export interface TenantUserRole {
    tenantId: string;
    role: UserRole;
}
