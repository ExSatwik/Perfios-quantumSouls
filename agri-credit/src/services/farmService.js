import { supabase } from '../supabaseClient';

// 1. GENERATE MOCK DATA (Keep this for fallback if needed)
export const generateFarmData = (id) => {
  // ... (You can leave your existing generateFarmData code here) ...
};

// 2. FETCH REAL FARMS FROM DB (CORRECTED)
export const fetchFarms = async () => {
  const { data, error } = await supabase
    .from('farms')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error("Error fetching farms:", error);
    return [];
  }

  return data.map(farm => {
    // FIX: Look at 'analysis_result' first, which is where Python saves data
    const aiData = farm.analysis_result || farm.ai_metrics || {};
    
    // Check if we actually have metrics
    const hasData = aiData.metrics && (aiData.metrics.ndvi !== undefined);

    return {
      id: farm.id,
      owner: farm.owner_name || 'Unknown',
      location: farm.location_name,
      // Use area from AI if available, else DB total_acres
      size: (hasData && aiData.metrics.area_ha) ? aiData.metrics.area_ha.toFixed(2) : (farm.total_acres || 0),
      crop: farm.crop_type,
      
      status: hasData ? 'analyzed' : 'pending',

      metrics: {
        // FIX: Read NDVI from the correct JSON path
        ndvi: hasData ? aiData.metrics.ndvi.toFixed(2) : '0.00',
        
        // FIX: Read Rainfall from the correct JSON path
        rainfall: hasData ? aiData.metrics.rainfall : '0', 
        
        // Default values for items not in your Python JSON yet
        soilMoisture: hasData ? "Optimized" : "Pending",
        lst: "30.5",
        rainfallDeficit: "-5%"
      },

      financials: {
        riskLevel: hasData ? determineRisk(aiData.financials?.rate_pct) : 'Medium',
        creditScore: hasData ? (850 - (aiData.financials?.rate_pct * 10)) : 650,
        
        // FIX: Read 'loan_usd' directly from JSON instead of calculating (Acres * 25000)
        suggestedLoan: hasData 
          ? "₹" + Math.round(aiData.financials?.loan_usd || 0).toLocaleString() 
          : "₹" + ((farm.total_acres || 0) * 25000).toLocaleString(),

        suggestedInterest: hasData ? `${aiData.financials?.rate_pct}%` : '---'
      },

      fertility: {
        recommendation: hasData ? aiData.agronomy?.recommendation : "Rotate crops for better nitrogen",
        declinePrediction: "5 years"
      }
    };
  });
};

// Helper to calculate risk based on the rate returned by Python
const determineRisk = (rate) => {
    if (!rate) return 'Medium';
    if (rate > 14) return 'High';
    if (rate > 10.5) return 'Medium';
    return 'Low';
};