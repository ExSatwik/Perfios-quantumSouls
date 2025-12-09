import { supabase } from '../supabaseClient';

console.log("🚀 DB SERVICE: NEW VERSION LOADED (Checking for Real Data...)");

export const getAllFarms = async () => {
  const { data, error } = await supabase
    .from('farms')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error("Supabase Error:", error);
    throw error;
  }
  
  return data.map(farm => {
    // 1. GRAB THE DATA
    const rawData = farm.analysis_result || farm.ai_metrics || {};
    
    // 2. CHECK: Does the JSON have data?
    const hasData = rawData.metrics && (rawData.metrics.ndvi !== undefined);
    
    // Debugging
    if (hasData) {
        console.log(`✅ FOUND REAL DATA for ${farm.farm_name}:`, rawData.financials);
    } 

    return {
      id: farm.id,
      name: farm.farm_name || "Unnamed Farm", 
      location: farm.location_name || farm.farm_name || "Unknown Location", 
      owner: farm.owner_name || "Unknown Owner",
      
      // SIZE
      size: (hasData && rawData.metrics.area_ha) ? rawData.metrics.area_ha.toFixed(2) : (farm.total_acres || 0),
      
      crop: farm.crop_type || "N/A",
      
      // STATUS
      status: hasData ? 'analyzed' : 'pending', 
      
      // 3. METRICS
      metrics: {
        ndvi: hasData ? rawData.metrics.ndvi.toFixed(2) : "0.00",
        rainfall: hasData ? rawData.metrics.rainfall : "0",
        soilMoisture: hasData ? "Optimized" : "Pending",
        lst: "30.5" 
      },
      
      // 4. FINANCIALS (This is where the fix is)
      financials: {
        // SAFE NAVIGATION (?.) prevents crashes if financials is missing
        suggestedInterest: hasData ? `${rawData.financials?.rate_pct}%` : '---',
        
        // THE LOAN FIX: Read directly from loan_usd
        suggestedLoan: hasData ? `₹${Math.round(rawData.financials?.loan_usd || 0).toLocaleString()}` : '---',
        
        riskLevel: hasData ? determineRisk(rawData.financials?.rate_pct) : 'Calculating...',
        creditScore: hasData ? (850 - (rawData.financials?.rate_pct * 10)) : 0
      },
      
      fertility: {
          recommendation: hasData ? rawData.agronomy?.recommendation : "Waiting for Satellite..."
      }
    };
  });
};

const determineRisk = (rate) => {
    if (!rate) return 'Pending';
    if (rate > 14) return 'High';
    if (rate > 10.5) return 'Medium';
    return 'Low';
};