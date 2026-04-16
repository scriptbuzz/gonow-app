import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, Tooltip, useMap } from 'react-leaflet';
import { LatLngExpression } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { DeliveryDestination, Customer } from '../types';

// Fix Leaflet's default marker icon issue in React
import L from 'leaflet';

// Define custom icons
const warehouseIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-gold.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});

const destIconBlue = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});

const destIconRed = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});

// Helper component to handle resizing
const MapResizer = () => {
    const map = useMap();
    useEffect(() => {
        const observer = new ResizeObserver(() => {
            map.invalidateSize();
        });
        // We observe the container of the map
        observer.observe(map.getContainer());
        return () => observer.disconnect();
    }, [map]);
    return null;
};

interface RouteMapProps {
    destinations: DeliveryDestination[];
    customers: Customer[];
    warehouseLocation: { lat: number; lng: number } | null;
    variant?: 'default' | 'original' | 'optimized';
    customPolyline?: { lat: number, lng: number }[];
}

const RouteMap: React.FC<RouteMapProps> = ({ destinations, customers, warehouseLocation, variant = 'default', customPolyline }) => {
    // Determine map center based on points or default to warehouse) -> Dest 1 -> Dest 2 ...
    const points: { lat: number; lng: number; name: string; type: 'warehouse' | 'stop'; order: number }[] = [];

    if (warehouseLocation) {
        points.push({
            lat: warehouseLocation.lat,
            lng: warehouseLocation.lng,
            name: 'Warehouse (Start)',
            type: 'warehouse',
            order: 0
        });
    }

    destinations.forEach((d, index) => {
        const cat = customers.find(c => c.id === d.customerId);
        if (cat?.coordinates) {
            points.push({
                lat: cat.coordinates.lat,
                lng: cat.coordinates.lng,
                name: `${index + 1}. ${cat.name} `,
                type: 'stop',
                order: index + 1
            });
        }
    });

    if (points.length === 0) {
        return <div className="h-full flex items-center justify-center bg-gray-100 text-gray-500 text-sm">No map data available</div>;
    }

    // Calculate center
    const centerLat = points.reduce((sum, p) => sum + p.lat, 0) / points.length;
    const centerLng = points.reduce((sum, p) => sum + p.lng, 0) / points.length;

    // Create polyline path
    // If customPolyline is provided (e.g. from Google Maps), use it. Otherwise, connect points linearly.
    let polylinePositions: LatLngExpression[] = [];

    if (customPolyline && customPolyline.length > 0) {
        polylinePositions = customPolyline.map(p => [p.lat, p.lng]);
    } else {
        polylinePositions = points.map(p => [p.lat, p.lng]);

        // Close the loop: Draw line back to start (Warehouse) to visualize Round Trip
        if (warehouseLocation && points.length > 1) {
            polylinePositions.push([warehouseLocation.lat, warehouseLocation.lng]);
        }
    }

    // Color based on variant
    const pathColor = variant === 'optimized' ? 'green' : 'red';
    const markerIcon = variant === 'optimized' ? destIconBlue : destIconRed;

    return (
        <MapContainer center={[centerLat, centerLng]} zoom={11} style={{ height: '100%', width: '100%', borderRadius: '0.5rem' }}>
            <MapResizer />
            <style>
                {`
                    .custom-tooltip {
                        background-color: rgba(255, 255, 255, 0.7) !important;
                        border: 1px solid rgba(0,0,0,0.2) !important;
                        box-shadow: none !important;
                        font-size: 11px !important;
                        padding: 2px 6px !important;
                        border-radius: 4px !important;
                        color: #333 !important;
                        margin-top: -10px !important; /* Pull it closer if direction is bottom */
                    }
                    /* Remove the little triangle arrow if desired to make it box-like */
                    .leaflet-tooltip-bottom:before {
                         border-bottom-color: rgba(255, 255, 255, 0.7) !important;
                    }
                `}
            </style>
            <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {/* Draw Path */}
            <Polyline positions={polylinePositions} pathOptions={{ color: pathColor, weight: 3, dashArray: variant === 'original' ? '5, 10' : undefined }} />

            {/* Draw Markers */}
            {points.map((p, idx) => (
                <Marker
                    key={idx}
                    position={[p.lat, p.lng]}
                    icon={p.type === 'warehouse' ? warehouseIcon : markerIcon}
                >
                    <Tooltip
                        permanent
                        direction="bottom"
                        offset={[0, 10]}
                        opacity={1} // We handle opacity in CSS for background to keep text readable? No, prop opacity affects whole element.
                        // User said "label more transparent". Opacity prop does that.
                        // But CSS can make background transparent while keeping text sharp.
                        // Let's use CSS and class.
                        className="custom-tooltip"
                    >
                        {p.name}
                    </Tooltip>
                    <Popup>
                        <strong>{p.name}</strong>
                    </Popup>
                </Marker>
            ))}
        </MapContainer>
    );
};

export default RouteMap;
