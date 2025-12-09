import React, { useState } from 'react';
import { Map as MapIcon } from 'lucide-react';

const FarmMapViewer = ({ farm }) => {
  const [activeLayer, setActiveLayer] = useState('satellite');

  const getLayerColor = () => {
    // Safety check for pending state
    if (!farm || !farm.metrics) return 'bg-gray-400';

    if (activeLayer === 'satellite') return 'bg-emerald-900';
    
    if (activeLayer === 'ndvi') {
      const health = parseFloat(farm.metrics.ndvi || 0);
      return health > 0.6 ? 'bg-green-500' : (health > 0.4 ? 'bg-yellow-400' : 'bg-red-400');
    }
    
    if (activeLayer === 'moisture') return 'bg-blue-400';
    return 'bg-gray-200';
  };

  return (
    <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-slate-200 h-full">
      <div className="p-4 border-b border-slate-100 flex justify-between items-center">
        <h3 className="font-semibold text-slate-800 flex items-center gap-2">
          <MapIcon size={18} /> Satellite Analysis
        </h3>
        <div className="flex gap-2 text-xs">
          {['satellite', 'ndvi', 'moisture'].map(layer => (
            <button
              key={layer}
              onClick={() => setActiveLayer(layer)}
              className={`px-3 py-1 rounded-full capitalize transition-all ${
                activeLayer === layer 
                  ? 'bg-blue-600 text-white shadow-md' 
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {layer === 'ndvi' ? 'Vegetation' : layer}
            </button>
          ))}
        </div>
      </div>
      
      {/* Map Visualization Area */}
      <div className="relative h-64 md:h-80 w-full bg-slate-100 overflow-hidden group">
        <div className="absolute inset-0 opacity-20 bg-map-pattern"></div>
        
        {/* The Farm Polygon Representation */}
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
          <div 
            className={`w-48 h-32 md:w-64 md:h-40 transform rotate-12 transition-colors duration-1000 ease-in-out border-2 border-white shadow-2xl ${getLayerColor()} opacity-80 backdrop-blur-sm relative`}
          >
            {/* Grid Lines Overlay */}
            <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.2)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.2)_1px,transparent_1px)] bg-[length:20px_20px]"></div>
          </div>
        </div>

        {/* Legend */}
        <div className="absolute bottom-4 right-4 bg-white/90 p-2 rounded-lg shadow-sm text-xs space-y-1 backdrop-blur-sm">
          <div className="font-semibold mb-1">Health Index (Real-time)</div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-green-500 rounded-full"></div>{'Healthy (>0.6)'}
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-yellow-400 rounded-full"></div> Avg (0.4-0.6)
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-red-400 rounded-full"></div> Poor (&lt;0.4)
          </div>
        </div>
      </div>
    </div>
  );
};

export default FarmMapViewer;