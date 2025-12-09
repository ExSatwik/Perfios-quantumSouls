import React from 'react';
import { Sprout, Loader2, AlertCircle } from 'lucide-react';

const AIAnalysisPanel = ({ farm }) => {
  // 1. Loading State
  if (farm.status === 'pending') {
      return (
        <div className="bg-gradient-to-br from-indigo-900 to-slate-900 text-white rounded-xl p-6 shadow-xl h-full flex flex-col items-center justify-center text-center border border-indigo-800">
            <Loader2 className="animate-spin h-10 w-10 text-indigo-400 mb-4" />
            <h3 className="font-bold text-lg">Satellite Analysis in Progress</h3>
            <p className="text-xs text-indigo-300 mt-2">Connecting to Sentinel-2 & CHIRPS...</p>
        </div>
      );
  }

  // 2. Safety Check
  if (!farm.financials) return null;

  return (
    <div className="bg-gradient-to-br from-indigo-900 to-slate-900 text-white rounded-xl p-6 shadow-xl h-full border border-indigo-800">
      <div className="flex items-center justify-between mb-6">
        <h3 className="font-bold text-lg flex items-center gap-2">
          <Sprout className="text-green-400" /> AI Backend Analysis
        </h3>
        <span className="text-xs bg-indigo-800 px-2 py-1 rounded text-indigo-200 border border-indigo-700">Model: Random Forest</span>
      </div>

      <div className="space-y-4">
        {/* Risk Assessment Bar */}
        <div className="bg-white/10 rounded-lg p-4 backdrop-blur-sm border border-white/10">
          <div className="flex justify-between items-center mb-2">
            <span className="text-indigo-200 text-sm">Lending Risk Level</span>
            <span className={`px-2 py-0.5 rounded text-xs font-bold ${
              farm.financials.riskLevel === 'High' ? 'bg-red-500 text-white' : 
              farm.financials.riskLevel === 'Medium' ? 'bg-yellow-500 text-black' : 'bg-green-500 text-white'
            }`}>
              {farm.financials.riskLevel.toUpperCase()}
            </span>
          </div>
          
          <div className="w-full bg-black/30 h-2 rounded-full overflow-hidden">
            <div 
              className={`h-full transition-all duration-1000 ${
                farm.financials.riskLevel === 'High' ? 'bg-red-500' : 
                farm.financials.riskLevel === 'Medium' ? 'bg-yellow-500' : 'bg-green-500'
              }`} 
              style={{ width: farm.financials.riskLevel === 'High' ? '85%' : farm.financials.riskLevel === 'Medium' ? '50%' : '15%' }}
            ></div>
          </div>
          <p className="text-xs text-indigo-300 mt-2">
            Based on {farm.metrics.rainfall}mm rainfall & NDVI {farm.metrics.ndvi}
          </p>
        </div>

        {/* Financial Predictions */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white/5 p-3 rounded-lg border border-white/5">
            <div className="text-indigo-300 text-xs mb-1">Max Loan Cap</div>
            {/* The Loan Amount Display */}
            <div className="text-xl font-bold text-green-300 truncate">
                {farm.financials.suggestedLoan}
            </div>
          </div>
          <div className="bg-white/5 p-3 rounded-lg border border-white/5">
            <div className="text-indigo-300 text-xs mb-1">Fair Interest Rate</div>
            {/* The Interest Rate Display */}
            <div className="text-xl font-bold text-blue-300">
                {farm.financials.suggestedInterest}
            </div>
          </div>
        </div>

        {/* Agronomic Advice */}
        <div className="mt-4 pt-4 border-t border-white/10">
          <div className="flex items-start gap-3">
            <AlertCircle size={16} className="text-yellow-400 mt-1" />
            <div>
              <p className="text-sm font-semibold text-white">Agronomic Advice</p>
              <p className="text-xs text-indigo-200 mt-1">
                 {farm.fertility.recommendation}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIAnalysisPanel;