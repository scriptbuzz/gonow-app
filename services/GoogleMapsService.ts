import { Loader } from '@googlemaps/js-api-loader';

let loader: Loader | null = null;
let directionsService: google.maps.DirectionsService | null = null;

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

export const initGoogleMaps = async (): Promise<void> => {
    if (!GOOGLE_MAPS_API_KEY) {
        console.warn("Google Maps API Key missing");
        return;
    }

    if (!loader) {
        loader = new Loader({
            apiKey: GOOGLE_MAPS_API_KEY,
            version: "weekly",
            libraries: ["places"]
        });
    }

    try {
        await loader.load();
        if (!directionsService) {
            directionsService = new google.maps.DirectionsService();
        }
    } catch (error) {
        console.error("Failed to load Google Maps API", error);
    }
};

interface OptimizeResult {
    optimizedOrder: number[]; // Indices of the stops in optimized order
    polyline: string; // Encoded polyline
    totalDistance: number; // in km
}

export const getOptimizedRoute = async (
    origin: { lat: number; lng: number },
    destinations: { lat: number; lng: number }[]
): Promise<OptimizeResult | null> => {
    if (!directionsService) await initGoogleMaps();
    if (!directionsService) return null;

    if (destinations.length === 0) return null;

    // Google Maps Waypoints limit is 25 (including origin/dest).
    // For free tier it might be lower, but let's assume standard usage.
    // If > 25, we might need a different approach (batches), but for now we stick to 25.

    const waypoints = destinations.map(d => ({
        location: new google.maps.LatLng(d.lat, d.lng),
        stopover: true
    }));

    const request: google.maps.DirectionsRequest = {
        origin: new google.maps.LatLng(origin.lat, origin.lng),
        destination: new google.maps.LatLng(origin.lat, origin.lng), // Round trip
        waypoints: waypoints,
        optimizeWaypoints: true,
        travelMode: google.maps.TravelMode.DRIVING,
    };

    try {
        const response = await directionsService.route(request);
        const route = response.routes[0];

        if (!route) return null;

        const waypointOrder = route.waypoint_order;
        const polyline = route.overview_polyline;

        let totalDistMeters = 0;
        route.legs.forEach(leg => {
            totalDistMeters += leg.distance?.value || 0;
        });

        return {
            optimizedOrder: waypointOrder,
            polyline: polyline,
            totalDistance: totalDistMeters / 1000
        };

    } catch (error) {
        console.error("Google Maps Directions Error:", error);
        return null;
    }
};
