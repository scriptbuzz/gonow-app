import { useState } from 'react';
import { Customer, DeliveryDestination } from '../types';
import { calculateDistance, twoOptOptimize } from '../utils/geoUtils';

interface UseRouteOptimizationProps {
    destinations: DeliveryDestination[];
    setDestinations: (destinations: DeliveryDestination[]) => void;
    allKnownCustomers: Customer[];
    warehouseLocation: { lat: number, lng: number } | null;
    setShowMap: (show: boolean) => void;
}

export const useRouteOptimization = ({
    destinations,
    setDestinations,
    allKnownCustomers,
    warehouseLocation,
    setShowMap
}: UseRouteOptimizationProps) => {
    const [originalDestinations, setOriginalDestinations] = useState<DeliveryDestination[]>([]);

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

        setDestinations(finalOrder);
        setShowMap(true);
    };

    return {
        originalDestinations,
        setOriginalDestinations,
        optimizeRoute
    };
};
