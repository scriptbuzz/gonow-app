import { useState } from 'react';
import { Customer, DeliveryDestination } from '../types';
import { calculateDistance, twoOptOptimize } from '../utils/geoUtils';
import { getOptimizedRoute } from '../services/GoogleMapsService';
import { decodePolyline } from '../utils/googleUtils';

interface UseRouteOptimizationProps {
    destinations: DeliveryDestination[];
    setDestinations: (destinations: DeliveryDestination[]) => void;
    allKnownCustomers: Customer[];
    warehouseLocation: { lat: number, lng: number } | null;
    setShowMap: (show: boolean) => void;
}

export interface OptimizationStats {
    totalDistance: number;
    polyline: { lat: number; lng: number }[];
    algorithm: 'Google Directions API' | 'Local 2-Opt Heuristic';
}

export const useRouteOptimization = ({
    destinations,
    setDestinations,
    allKnownCustomers,
    warehouseLocation,
    setShowMap
}: UseRouteOptimizationProps) => {
    const [originalDestinations, setOriginalDestinations] = useState<DeliveryDestination[]>([]);
    const [optimizationStats, setOptimizationStats] = useState<OptimizationStats | null>(null);

    const optimizeRoute = async () => {
        if (destinations.length < 2) return;

        setOriginalDestinations([...destinations]);

        // 1. Prepare Data
        const validDestinations = destinations.map(d => {
            const cat = allKnownCustomers.find(c => c.id === d.customerId);
            return {
                ...d,
                coordinates: cat?.coordinates
            };
        });

        const withCoords = validDestinations.filter(d => d.coordinates);
        const withoutCoords = validDestinations.filter(d => !d.coordinates);

        if (withCoords.length === 0) return;

        // CHECK FOR GOOGLE MAPS KEY
        const useGoogle = !!import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

        if (useGoogle && warehouseLocation) {
            // Use Google Maps Optimization
            const coords = withCoords.map(d => d.coordinates!);

            try {
                const result = await getOptimizedRoute(warehouseLocation, coords);
                if (result) {
                    // Reorder destinations based on optimizedOrder
                    const reorderedWithCoords = result.optimizedOrder.map(index => withCoords[index]);

                    // Recombine
                    const finalOrder = [...reorderedWithCoords, ...withoutCoords].map(d => {
                        const { coordinates, ...rest } = d;
                        return rest;
                    });

                    setDestinations(finalOrder);
                    setOptimizationStats({
                        totalDistance: result.totalDistance,
                        polyline: decodePolyline(result.polyline),
                        algorithm: 'Google Directions API'
                    });
                    setShowMap(true);
                    return;
                }
            } catch (err) {
                console.error("Google optimization failed, falling back to local 2-opt", err);
            }
        }

        // Fallback or No Key: Local 2-Opt
        setOptimizationStats(null); // Clear previous Google stats if any

        // 2. Initial Solution (Greedy Nearest Neighbor)
        let greedySorted: typeof withCoords = [];
        let remaining = [...withCoords];
        let currentPos = warehouseLocation;

        if (currentPos) {
            // Find closest to warehouse
            let nearestIndex = -1;
            let minDist = Infinity;
            for (let i = 0; i < remaining.length; i++) {
                const dist = calculateDistance(currentPos.lat, currentPos.lng, remaining[i].coordinates!.lat, remaining[i].coordinates!.lng);
                if (dist < minDist) {
                    minDist = dist;
                    nearestIndex = i;
                }
            }
            if (nearestIndex !== -1) {
                greedySorted.push(remaining[nearestIndex]);
                remaining.splice(nearestIndex, 1);
            }
        } else {
            // Fallback: Start with the first item in the list if no warehouse
            greedySorted.push(remaining[0]);
            remaining.splice(0, 1);
        }

        // Connect the rest via Nearest Neighbor
        while (remaining.length > 0) {
            const last = greedySorted[greedySorted.length - 1];
            let nearestIndex = -1;
            let minDist = Infinity;
            for (let i = 0; i < remaining.length; i++) {
                const dist = calculateDistance(last.coordinates!.lat, last.coordinates!.lng, remaining[i].coordinates!.lat, remaining[i].coordinates!.lng);
                if (dist < minDist) {
                    minDist = dist;
                    nearestIndex = i;
                }
            }
            if (nearestIndex !== -1) {
                greedySorted.push(remaining[nearestIndex]);
                remaining.splice(nearestIndex, 1);
            } else {
                greedySorted.push(...remaining);
                break;
            }
        }

        // 3. Refine with 2-Opt (Swapping crossed lines)
        let optimizedRoute: typeof withCoords;

        if (warehouseLocation) {
            // Optimize the WHOLE list relative to Warehouse
            optimizedRoute = twoOptOptimize(greedySorted, warehouseLocation);
        } else {
            // Optimize greedySorted[1...N] relative to greedySorted[0] (Head is fixed start)
            const head = greedySorted[0];
            const tail = greedySorted.slice(1);
            if (tail.length > 0) {
                const optimizedTail = twoOptOptimize(tail, head.coordinates!);
                optimizedRoute = [head, ...optimizedTail];
            } else {
                optimizedRoute = greedySorted;
            }
        }

        // Recombine
        const finalOrder = [...optimizedRoute, ...withoutCoords].map(d => {
            const { coordinates, ...rest } = d;
            return rest;
        });

        // Calculate Stats for Local Optimization
        let dist = 0;
        const polyPts: { lat: number, lng: number }[] = [];

        if (warehouseLocation) polyPts.push(warehouseLocation);

        optimizedRoute.forEach((d, i) => {
            if (d.coordinates) {
                polyPts.push(d.coordinates);
                const prev = i === 0
                    ? (warehouseLocation || d.coordinates)
                    : optimizedRoute[i - 1].coordinates!;

                dist += calculateDistance(prev.lat, prev.lng, d.coordinates.lat, d.coordinates.lng);
            }
        });

        // Return trip to warehouse
        if (warehouseLocation && optimizedRoute.length > 0) {
            const last = optimizedRoute[optimizedRoute.length - 1].coordinates!;
            dist += calculateDistance(last.lat, last.lng, warehouseLocation.lat, warehouseLocation.lng);
            polyPts.push(warehouseLocation);
        }

        setDestinations(finalOrder);
        setOptimizationStats({
            totalDistance: dist,
            polyline: polyPts,
            algorithm: 'Local 2-Opt Heuristic'
        });
        setShowMap(true);
    };

    return {
        originalDestinations,
        setOriginalDestinations,
        optimizeRoute,
        optimizationStats
    };
};
