import { supabase } from '../supabaseClient'; // <--- THIS WAS MISSING

// 1. GENERATE MOCK DATA (For fallback/simulation)
export const generateFarmData = (id) => {
  const baseHealth = 0.6 + Math.random() * 0.3;
  const risk = Math.random() > 0.7 ? 'High' : (Math.random() > 0.4 ? 'Medium' : 'Low');
  
  return {
    id,
    owner: `Farmer ${id}`,
    location: `District ${String.fromCharCode(65 + (id % 5))}, Village ${id}`,
    size: 2 + Math.floor(Math.random() * 10),
    crop: ['Wheat', 'Rice', 'Cotton', 'Sugarcane'][Math.floor(Math.random() * 4)],
    sowingDate: '2024-11-15',
    soilType: ['Alluvial', 'Black', 'Red', 'Laterite'][Math.floor(Math.random() * 4)],
    metrics: {
      ndvi: baseHealth.toFixed(2), 
      ndwi: (Math.random() * 0.5 - 0.1).toFixed(2), 
      lst: (25 + Math.random() * 10).toFixed(1),
      soilMoisture: (30 + Math.random() * 40).toFixed(0) + '%',
      rainfallDeficit: Math.floor(Math.random() * 20) - 5 + '%',
    },
    financials: {
      estimatedYield: (20 + Math.random() * 10).toFixed(1) + ' quintals/acre',
      marketValue: '₹' + (40000 + Math.random() * 20000).toLocaleString(),
      creditScore: Math.floor(600 + Math.random() * 250),
      suggestedLoan: '₹' + (50000 + Math.floor(Math.random() * 100000)).toLocaleString(),
      suggestedInterest: (8 + Math.random() * 6).toFixed(1) + '%',
      riskLevel: risk
    },
    fertility: {
      currentStatus: 'Optimal',
      declinePrediction: Math.floor(3 + Math.random() * 5) + ' years',
      recommendation: 'Rotate with legumes next season'
    }
  };
};

// 2. FETCH REAL FARMS FROM DB
export const fetchFarms = async () => {
  const { data, error } = await supabase
    .from('farms')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error("Error fetching farms:", error);
    return [];
  }

  return data.map(farm => ({
    id: farm.id,
    owner: farm.owner_name || 'Unknown',
    location: farm.location_name,
    size: farm.total_acres,
    crop: farm.crop_type,
    metrics: {
      ndvi: farm.ai_metrics?.ndvi || '0.00',
      soilMoisture: farm.ai_metrics?.soilMoisture || '0%',
      lst: "30.5",
      rainfallDeficit: "-5%"
    },
    financials: {
      riskLevel: farm.ai_metrics?.riskLevel || 'Medium',
      creditScore: farm.ai_metrics?.creditScore || 650,
      suggestedLoan: "₹" + ((farm.total_acres || 0) * 25000).toLocaleString()
    },
    fertility: {
      recommendation: "Rotate crops for better nitrogen",
      declinePrediction: "5 years"
    }
  }));
};