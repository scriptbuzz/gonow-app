/**
 * Decodes an encoded Google Maps polyline string into an array of Lat/Lng coordinates.
 * Compatible with Leaflet's [lat, lng] format.
 */
export const decodePolyline = (encoded: string): { lat: number; lng: number }[] => {
    if (!encoded) {
        return [];
    }
    const poly: { lat: number; lng: number }[] = [];
    let index = 0, len = encoded.length;
    let lat = 0, lng = 0;

    while (index < len) {
        let b, shift = 0, result = 0;
        do {
            b = encoded.charCodeAt(index++) - 63;
            result |= (b & 0x1f) << shift;
            shift += 5;
        } while (b >= 0x20);
        const dlat = ((result & 1) !== 0 ? ~(result >> 1) : (result >> 1));
        lat += dlat;

        shift = 0;
        result = 0;
        do {
            b = encoded.charCodeAt(index++) - 63;
            result |= (b & 0x1f) << shift;
            shift += 5;
        } while (b >= 0x20);
        const dlng = ((result & 1) !== 0 ? ~(result >> 1) : (result >> 1));
        lng += dlng;

        const p: { lat: number; lng: number } = { lat: lat / 1e5, lng: lng / 1e5 };
        poly.push(p);
    }
    return poly;
};
