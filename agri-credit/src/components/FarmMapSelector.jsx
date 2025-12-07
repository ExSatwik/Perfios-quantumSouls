import React, { useState } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, Rectangle } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

// --- 1. Fix for broken Marker Icons in React-Leaflet ---
import L from 'leaflet';
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

// --- 2. Internal Component to Handle Clicks ---
const LocationMarker = ({ onLocationSelected }) => {
    const [position, setPosition] = useState(null);
    const [bbox, setBbox] = useState(null);

    const map = useMapEvents({
        click(e) {
            const { lat, lng } = e.latlng;
            setPosition(e.latlng);
            
            // AUTOMATICALLY CREATE A BOX AROUND THE CLICK
            // 0.002 degrees is roughly 5 acres (approx 200m x 200m)
            const offset = 0.002; 
            const bounds = [
                [lat - offset, lng - offset], // Bottom Left
                [lat + offset, lng + offset]  // Top Right
            ];
            
            setBbox(bounds);

            // Create GeoJSON Polygon to send to Python Backend
            const geoJson = {
                type: "Polygon",
                coordinates: [[
                    [lng - offset, lat - offset],
                    [lng + offset, lat - offset],
                    [lng + offset, lat + offset],
                    [lng - offset, lat + offset],
                    [lng - offset, lat - offset]
                ]]
            };
            
            onLocationSelected(geoJson);
        },
    });

    return position ? (
        <>
            <Marker position={position} />
            {/* Draw a green box to show the selected area */}
            {bbox && <Rectangle bounds={bbox} pathOptions={{ color: 'green', weight: 2, fillOpacity: 0.2 }} />}
        </>
    ) : null;
};

// --- 3. Main Component ---
const FarmMapSelector = ({ onFarmDrawn }) => {
  return (
    <div className="h-64 w-full rounded-lg overflow-hidden border-2 border-slate-300 relative z-0">
      <MapContainer center={[22.9734, 78.6569]} zoom={5} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; OpenStreetMap'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {/* Satellite Layer for better visibility */}
        <TileLayer
            url="http://{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}"
            subdomains={['mt0', 'mt1', 'mt2', 'mt3']}
            opacity={0.6}
        />
        
        <LocationMarker onLocationSelected={onFarmDrawn} />
      </MapContainer>
      
      <div className="absolute bottom-2 left-2 right-2 bg-white/90 p-2 rounded text-xs text-center shadow-md z-[1000] font-semibold text-slate-700">
          👆 Click map to mark farm center (Auto-selects 5 acres)
      </div>
    </div>
  );
};

export default FarmMapSelector;