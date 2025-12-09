import React, { useState } from 'react';
import { MapContainer, TileLayer, Marker, Polygon, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

// Fix icons
let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

const DrawingController = ({ points, setPoints, onComplete }) => {
    useMapEvents({
        click(e) {
            const newPoints = [...points, [e.latlng.lat, e.latlng.lng]];
            setPoints(newPoints);
            onComplete(newPoints); // Send up to parent immediately
        },
    });
    return null;
};

const FarmMapSelector = ({ onFarmDrawn }) => {
  const [points, setPoints] = useState([]);

  const handleReset = (e) => {
    e.stopPropagation(); // Prevent map click
    setPoints([]);
    onFarmDrawn(null);
  };

  const handlePointsUpdate = (newPoints) => {
    if (newPoints.length >= 3) {
      // Close the loop for GeoJSON (First point = Last point)
      const closedLoop = [...newPoints, newPoints[0]];
      
      // Convert to GeoJSON format: [ [ [lng, lat], [lng, lat] ... ] ]
      // Note: GeoJSON uses [Longitude, Latitude] order!
      const geoJsonCoords = closedLoop.map(p => [p[1], p[0]]); 
      
      const geoJson = {
          type: "Polygon",
          coordinates: [geoJsonCoords]
      };
      onFarmDrawn(geoJson);
    }
  };

  return (
    <div className="h-64 w-full rounded-lg overflow-hidden border-2 border-slate-300 relative z-0">
      <MapContainer center={[22.9734, 78.6569]} zoom={5} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; OpenStreetMap'
          url="https://{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}"
          subdomains={['mt0', 'mt1', 'mt2', 'mt3']}
        />
        
        {/* Draw the Polygon as the user clicks */}
        {points.length > 0 && (
            <>
                {points.map((p, idx) => <Marker key={idx} position={p} />)}
                <Polygon positions={points} pathOptions={{ color: 'blue' }} />
            </>
        )}

        <DrawingController points={points} setPoints={setPoints} onComplete={handlePointsUpdate} />
      </MapContainer>
      
      {/* Controls */}
      <div className="absolute bottom-2 left-2 right-2 flex justify-between z-[1000]">
        <div className="bg-white/90 p-2 rounded text-xs font-semibold text-slate-700 shadow">
            {points.length < 3 ? "👆 Click map points to draw farm" : "✅ Farm Shape Valid"}
        </div>
        <button 
            onClick={handleReset}
            className="bg-red-500 text-white px-3 py-1 rounded text-xs shadow hover:bg-red-600"
        >
            Reset Map
        </button>
      </div>
    </div>
  );
};

export default FarmMapSelector;