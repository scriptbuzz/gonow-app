/**
 * Calculate the distance between two points in km using the Haversine formula
 */
export const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number) => {
    const R = 6371; // Radius of the earth in km
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lng2 - lng1) * (Math.PI / 180);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c; // Distance in km
};

/**
 * Calculate the total distance of a path
 */
export const calculateTotalDistance = (points: { lat: number, lng: number }[]) => {
    let total = 0;
    for (let i = 0; i < points.length - 1; i++) {
        total += calculateDistance(points[i].lat, points[i].lng, points[i + 1].lat, points[i + 1].lng);
    }
    return total;
};

/**
 * Basic 2-Opt optimization algorithm for TSP
 */
export const twoOptOptimize = (route: any[], startLocation: { lat: number, lng: number } | null) => {
    let bestRoute = [...route];
    let improved = true;
    let count = 0;
    const MAX_ITERATIONS = 50; // Prevent infinite loops

    while (improved && count < MAX_ITERATIONS) {
        improved = false;
        count++;

        for (let i = 0; i < bestRoute.length - 1; i++) {
            for (let k = i + 1; k < bestRoute.length; k++) {
                const newRoute = [...bestRoute];
                // Reverse segment from i to k
                const segment = newRoute.slice(i, k + 1).reverse();
                newRoute.splice(i, segment.length, ...segment);

                // Calculate distances
                // If startLocation is provided, we treat this as a Closed Loop Optimization (Depot -> Points -> Depot)
                // Actually TSP usually implies returning to start.
                // Current UI Flow: Start -> A -> B -> C -> End (if no return req).
                // Requirement: "take the full trip into consideration" (Departure and Return).

                let currentPath = bestRoute.map(r => r.coordinates);
                let candidatePath = newRoute.map(r => r.coordinates);

                if (startLocation) {
                    // Full Trip: Start -> Nodes -> Start
                    currentPath = [startLocation, ...currentPath, startLocation];
                    candidatePath = [startLocation, ...candidatePath, startLocation];
                }

                const currentDist = calculateTotalDistance(currentPath);
                const candidateDist = calculateTotalDistance(candidatePath);

                if (candidateDist < currentDist) {
                    bestRoute = newRoute;
                    improved = true;
                }
            }
        }
    }
    return bestRoute;
};
