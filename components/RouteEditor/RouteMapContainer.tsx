import React from 'react';
import { X, MapIcon, Minimize2, Maximize2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { DeliveryDestination, Customer } from '../../types';
import RouteMap from '../RouteMap';
import { calculateTotalDistance } from '../../utils/geoUtils';

interface RouteMapContainerProps {
    showMap: boolean;
    setShowMap: (show: boolean) => void;
    isMapExpanded: boolean;
    setIsMapExpanded: (val: boolean) => void;
    destinations: DeliveryDestination[];
    originalDestinations: DeliveryDestination[];
    allKnownCustomers: Customer[];
    warehouseLocation: { lat: number, lng: number } | null;
}

export const RouteMapContainer: React.FC<RouteMapContainerProps> = ({
    showMap,
    setShowMap,
    isMapExpanded,
    setIsMapExpanded,
    destinations,
    originalDestinations,
    allKnownCustomers,
    warehouseLocation
}) => {
    const { t } = useTranslation();

    if (!showMap) return null;

    const isDifferent = originalDestinations.length > 0 &&
        JSON.stringify(destinations.map(d => d.customerId)) !== JSON.stringify(originalDestinations.map(d => d.customerId));

    const calculatePathDistance = (dests: DeliveryDestination[]) => {
        if (!warehouseLocation) return 0;
        const points = [warehouseLocation];
        dests.forEach(d => {
            const c = allKnownCustomers.find(cust => cust.id === d.customerId);
            if (c?.coordinates) points.push(c.coordinates);
        });
        if (points.length > 1) points.push(warehouseLocation);
        return calculateTotalDistance(points);
    };

    const currentDist = calculatePathDistance(destinations);
    const originalDist = isDifferent ? calculatePathDistance(originalDestinations) : 0;
    const savings = isDifferent ? originalDist - currentDist : 0;

    return (
        <div className="absolute inset-0 z-50 bg-white flex flex-col animate-fade-in">
            <div className="flex justify-between items-center p-4 border-b border-gray-100 shrink-0">
                <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                    <MapIcon size={20} className="text-brand" /> {t('routes.optimization.title')}
                </h3>
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => setIsMapExpanded(!isMapExpanded)}
                        className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-500 transition-colors"
                        title={isMapExpanded ? t('routes.optimization.collapse') : t('routes.optimization.expand')}
                    >
                        {isMapExpanded ? <Minimize2 size={20} /> : <Maximize2 size={20} />}
                    </button>
                    <button
                        onClick={() => setShowMap(false)}
                        className="p-1.5 hover:bg-gray-100 rounded-full text-gray-500 transition-colors"
                    >
                        <X size={24} />
                    </button>
                </div>
            </div>

            {/* Stats Header (Only if optimized) */}
            {isDifferent && (
                <div className="bg-emerald-50 border-b border-emerald-100 px-4 py-2 flex flex-wrap gap-4 items-center justify-center text-sm md:text-base">
                    <div className="flex items-center gap-1.5">
                        <span className="text-emerald-700 font-medium">{t('routes.optimization.original')}:</span>
                        <span className="font-bold text-gray-700">{originalDist.toFixed(1)} km</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <span className="text-emerald-700 font-medium">{t('routes.optimization.optimized')}:</span>
                        <span className="font-bold text-gray-700">{currentDist.toFixed(1)} km</span>
                    </div>
                    <div className="flex items-center gap-1 bg-emerald-100 px-2 py-0.5 rounded-lg border border-emerald-200">
                        <span className="text-emerald-800 font-bold">{t('routes.optimization.saved')}: {savings.toFixed(1)} km</span>
                    </div>
                </div>
            )}

            <div className={`flex-1 overflow-y-auto p-4 bg-gray-50 ${isMapExpanded && isDifferent ? 'grid grid-cols-1 md:grid-cols-2 gap-4' : 'space-y-4'}`}>
                {/* Optimized / Current View */}
                <div className={`bg-white p-3 rounded-xl shadow-sm border border-gray-200 flex flex-col transition-all duration-300 ${isMapExpanded ? 'h-full min-h-[400px]' : 'h-[300px]'}`}>
                    <div className="flex justify-between items-center mb-2 px-1 shrink-0">
                        <span className="text-sm font-medium text-brand flex items-center gap-1">
                            <div className="w-2 h-2 rounded-full bg-brand" /> {isDifferent ? t('routes.optimization.optimizedRoute') : t('routes.optimization.current')}
                        </span>
                        <div className="flex items-center gap-3">
                            {!isDifferent && <span className="text-xs font-bold text-gray-500 bg-gray-100 px-2 py-0.5 rounded">{currentDist.toFixed(1)} km</span>}
                            <span className="text-xs text-gray-400">{destinations.length} Stops</span>
                        </div>
                    </div>
                    <div className="flex-1 w-full bg-gray-100 rounded-lg overflow-hidden border border-gray-100 relative z-0">
                        <RouteMap destinations={destinations} customers={allKnownCustomers} warehouseLocation={warehouseLocation} variant="optimized" />
                    </div>
                </div>

                {/* Original View */}
                {isDifferent && (
                    <div className={`bg-white p-3 rounded-xl shadow-sm border border-gray-200 flex flex-col transition-all duration-300 ${isMapExpanded ? 'h-full min-h-[400px]' : 'h-[300px]'}`}>
                        <div className="flex justify-between items-center mb-2 px-1 shrink-0">
                            <span className="text-sm font-medium text-red-700 flex items-center gap-1">
                                <div className="w-2 h-2 rounded-full bg-red-500" /> {t('routes.optimization.originalOrder')}
                            </span>
                            <span className="text-xs text-gray-400">{t('routes.optimization.beforeOptimization')}</span>
                        </div>
                        <div className="flex-1 w-full bg-gray-100 rounded-lg overflow-hidden border border-gray-100 relative z-0">
                            <RouteMap destinations={originalDestinations} customers={allKnownCustomers} warehouseLocation={warehouseLocation} variant="original" />
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
