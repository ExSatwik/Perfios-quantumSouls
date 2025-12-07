import { supabase } from '../supabaseClient';

// --- FOR FARMERS ---

/**
 * Adds a farm to the database.
 * NOTE: In a real app, you would call your Python AI API here first
 * to get the 'ai_metrics' before saving.
 */
export const addFarmToDB = async (farmDetails, userId) => {
  // 1. Simulate AI Calculation (Replace this with Python API call later)
  const simulatedAI = {
    ndvi: (0.5 + Math.random() * 0.4).toFixed(2),
    soilMoisture: (30 + Math.random() * 50).toFixed(0) + '%',
    riskLevel: Math.random() > 0.7 ? 'High' : 'Low',
    creditScore: Math.floor(600 + Math.random() * 250)
  };

  // 2. Insert into Supabase
  const { data, error } = await supabase
    .from('farms')
    .insert([
      {
        owner_id: userId,
        owner_name: farmDetails.ownerName,
        location_name: farmDetails.location,
        total_acres: farmDetails.size,
        crop_type: farmDetails.crop,
        ai_metrics: simulatedAI // Saving the JSON blob
      }
    ])
    .select();

  if (error) {
    console.error("Error adding farm:", error);
    throw error;
  }
  return data;
};

// --- FOR LENDERS ---

/**
 * Fetches all farms for the Lender Dashboard
 */
export const getAllFarms = async () => {
  const { data, error } = await supabase
    .from('farms')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  
  // Transform DB data to match your UI components if necessary
  return data.map(farm => ({
    id: farm.id,
    owner: farm.owner_name,
    location: farm.location_name,
    size: farm.total_acres,
    crop: farm.crop_type,
    // Unpacking the JSON metrics
    metrics: {
      ndvi: farm.ai_metrics.ndvi,
      soilMoisture: farm.ai_metrics.soilMoisture,
      lst: "30.5", // Default or stored in JSON
    },
    financials: {
      riskLevel: farm.ai_metrics.riskLevel,
      creditScore: farm.ai_metrics.creditScore,
      suggestedLoan: "₹" + (farm.total_acres * 25000).toString()
    }
  }));
};