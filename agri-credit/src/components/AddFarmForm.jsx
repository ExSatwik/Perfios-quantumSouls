import React, { useState, useEffect } from 'react'; // Added useEffect
import { Loader2 } from 'lucide-react';
import FarmMapSelector from './FarmMapSelector';
import { supabase } from '../supabaseClient';

const AddFarmForm = ({ currentUser, onFarmAdded }) => {
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  
  const [formData, setFormData] = useState({
    ownerName: '', // Initialize empty, let useEffect handle it
    location: '',
    cropType: 'Wheat',
    loanAmount: '',
    duration: '',
    livestockCount: '0',
    livestockType: 'None',
    geometry: null
  });

  // FIX 1: Update name automatically when currentUser loads
  useEffect(() => {
    if (currentUser?.user_metadata?.full_name) {
      setFormData(prev => ({
        ...prev,
        ownerName: currentUser.user_metadata.full_name
      }));
    }
  }, [currentUser]);

  const handleSaveAndAnalyze = async () => {
    // FIX 2: Safety check for logged in user
    if (!currentUser?.id) {
        alert("User session not found. Please log in again.");
        return;
    }

    if (!formData.geometry) {
        alert("Please draw the farm on the map first!");
        return;
    }

    setLoading(true);
    setStatusMsg("Saving Application...");

    try {
      const { data: farmData, error: dbError } = await supabase
        .from('farms')
        .insert([{
            owner_id: currentUser.id, 
            owner_name: formData.ownerName || "Unknown Farmer", 
            farm_name: formData.location, 
            location_name: formData.location, 
            
            crop_type: formData.cropType,
            livestock_type: formData.livestockType,
            livestock_count: parseInt(formData.livestockCount) || 0,
            
            // FIX 3: Use Number/parseFloat for currency, not parseInt
            loan_request: Number(formData.loanAmount) || 0,
            duration_months: parseInt(formData.duration) || 0,
            
            location_data: formData.geometry,
            
            total_acres: 0, 
            status: 'pending', 
            analysis_result: {} 
        }])
        .select()
        .single();

      if (dbError) throw dbError;

      const farmId = farmData.id;
      setStatusMsg("Running Satellite Analysis...");

      const response = await fetch('http://127.0.0.1:5000/analyze-farm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ farm_id: farmId }) 
      });

      const result = await response.json();
      
      if (result.status === 'success') {
          setStatusMsg("Analysis Complete!");
          if (onFarmAdded) onFarmAdded(); 
      } else {
          throw new Error(result.message || "Analysis Failed");
      }
      
    } catch (error) {
      console.error(error);
      alert("Error: " + error.message);
    } finally {
      setLoading(false);
      setStatusMsg("");
    }
  };

  return (
    <div className="space-y-4">
      <h3 className="font-bold text-slate-800 text-lg">New Loan Request</h3>
      
      {/* Name Input */}
      <div>
        <label className="block text-xs font-bold text-slate-600">Farmer Name</label>
        <input 
          type="text" className="w-full p-2 border rounded"
          placeholder="e.g. Ramesh Kumar"
          value={formData.ownerName}
          onChange={e => setFormData({...formData, ownerName: e.target.value})} 
        />
      </div>

      {/* ... Rest of your inputs remain the same ... */}
      
      {/* Location */}
      <div>
        <label className="block text-xs font-bold text-slate-600">Farm Location / Name</label>
        <input 
          type="text" className="w-full p-2 border rounded"
          placeholder="e.g. Plot 4, Indore"
          value={formData.location}
          onChange={e => setFormData({...formData, location: e.target.value})} 
        />
      </div>

       {/* Crop Selection */}
       <div>
        <label className="block text-xs font-bold text-slate-600">Primary Crop</label>
        <select 
            className="w-full p-2 border rounded"
            value={formData.cropType}
            onChange={e => setFormData({...formData, cropType: e.target.value})}
        >
            <option value="Wheat">Wheat</option>
            <option value="Rice">Rice</option>
            <option value="Corn">Corn</option>
            <option value="Soybean">Soybean</option>
            <option value="Cotton">Cotton</option>
            <option value="Sugarcane">Sugarcane</option>
        </select>
      </div>

      {/* Loan Details */}
      <div className="grid grid-cols-2 gap-4">
        <div>
            <label className="block text-xs font-bold text-slate-600">Loan Amount (₹)</label>
            <input 
              type="number" className="w-full p-2 border rounded"
              value={formData.loanAmount}
              onChange={e => setFormData({...formData, loanAmount: e.target.value})} 
            />
        </div>
        <div>
            <label className="block text-xs font-bold text-slate-600">Duration (Months)</label>
            <input 
              type="number" className="w-full p-2 border rounded"
              value={formData.duration}
              onChange={e => setFormData({...formData, duration: e.target.value})} 
            />
        </div>
      </div>

      {/* Livestock Details */}
      <div className="grid grid-cols-2 gap-4">
        <div>
            <label className="block text-xs font-bold text-slate-600">Livestock Type</label>
            <select 
                className="w-full p-2 border rounded"
                value={formData.livestockType}
                onChange={e => setFormData({...formData, livestockType: e.target.value})}
            >
                <option value="None">None</option>
                <option value="Cattle">Cattle (Cows)</option>
                <option value="Buffalo">Buffalo</option>
                <option value="Goats/Sheep">Goats / Sheep</option>
                <option value="Poultry">Poultry</option>
            </select>
        </div>
        <div>
            <label className="block text-xs font-bold text-slate-600">Count</label>
            <input 
              type="number" className="w-full p-2 border rounded"
              value={formData.livestockCount}
              onChange={e => setFormData({...formData, livestockCount: e.target.value})} 
            />
        </div>
      </div>

      {/* Map */}
      <div className="mt-4">
        <label className="block text-xs font-bold text-slate-600 mb-2">Draw Farm Boundaries</label>
        <FarmMapSelector onFarmDrawn={(geom) => setFormData({...formData, geometry: geom})} />
      </div>

      <button 
        onClick={handleSaveAndAnalyze}
        disabled={loading || !formData.geometry}
        className="w-full bg-indigo-600 text-white py-3 rounded-lg font-bold mt-4 disabled:bg-slate-300 flex justify-center items-center gap-2"
      >
        {loading ? <><Loader2 className="animate-spin" /> {statusMsg}</> : 'Submit Application'}
      </button>
    </div>
  );
};

export default AddFarmForm;