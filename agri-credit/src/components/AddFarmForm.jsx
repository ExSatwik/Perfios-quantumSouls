import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import FarmMapSelector from './FarmMapSelector';
import { supabase } from '../supabaseClient';

const AddFarmForm = ({ currentUser, onFarmAdded }) => {
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1); // 1: Details, 2: Map
  const [formData, setFormData] = useState({
    location: '',
    loanAmount: '',
    duration: '', // months
    geometry: null // Will store GeoJSON
  });

  const handleAnalysis = async () => {
    setLoading(true);
    try {
      // 1. CALL PYTHON AI BACKEND
      const response = await fetch('http://127.0.0.1:5000/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            geometry: formData.geometry,
            loanAmount: formData.loanAmount,
            duration: formData.duration
        })
      });
      
      const aiResults = await response.json();

      // 2. SAVE TO SUPABASE
      // Note: You need to update your 'farms' table to allow text/numeric storage for these new fields
      const { error } = await supabase.from('farms').insert([{
        owner_id: currentUser.id,
        owner_name: currentUser.name,
        location_name: formData.location,
        // We store the full analysis in the JSONB column
        ai_metrics: {
            ...aiResults.metrics,
            ...aiResults.financials,
            ...aiResults.agronomy,
            loanRequest: formData.loanAmount,
            duration: formData.duration
        },
        total_acres: 5.5 // In real app, calculate from geometry
      }]);

      if (error) throw error;

      if (onFarmAdded) onFarmAdded();
      
    } catch (error) {
      alert("Analysis Failed: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <h3 className="font-bold text-slate-800 text-lg">New Loan Request</h3>
      
      <div>
        <label className="block text-xs font-bold text-slate-600">Farm Location Name</label>
        <input 
          type="text" className="w-full p-2 border rounded"
          value={formData.location}
          onChange={e => setFormData({...formData, location: e.target.value})} 
        />
      </div>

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

      <div className="mt-4">
        <label className="block text-xs font-bold text-slate-600 mb-2">Draw Farm Boundaries</label>
        <FarmMapSelector onFarmDrawn={(geom) => setFormData({...formData, geometry: geom})} />
      </div>

      <button 
        onClick={handleAnalysis}
        disabled={loading || !formData.geometry}
        className="w-full bg-indigo-600 text-white py-3 rounded-lg font-bold mt-4 disabled:bg-slate-300 flex justify-center"
      >
        {loading ? <Loader2 className="animate-spin" /> : 'Run AI Analysis & Apply'}
      </button>
    </div>
  );
};

export default AddFarmForm;
