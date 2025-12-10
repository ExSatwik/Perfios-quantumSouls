import os
import datetime
import json
import numpy as np
import pandas as pd
from flask import Flask, request, jsonify
from flask_cors import CORS
from sklearn.ensemble import RandomForestRegressor
from sklearn.multioutput import MultiOutputRegressor
import ee
from supabase import create_client, Client

app = Flask(__name__)
CORS(app)

# --- CONFIGURATION ---
# REPLACE WITH YOUR REAL KEYS
SUPABASE_URL = "https://vhmipenqmmhvljrcfrnv.supabase.co"
SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZobWlwZW5xbW1odmxqcmNmcm52Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2NDg2MzcxOSwiZXhwIjoyMDgwNDM5NzE5fQ.5LjNsiCs3Qta7hyiDx7rEd9h8LsNlw7AzuatNzvJcuc" # Use Service Role Key for writing!

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

try:
    ee.Initialize(project='charged-scholar-480015-j9') # Replace with REAL Project ID
    print("✅ Google Earth Engine Initialized.")
except Exception as e:
    print(f"⚠️ GEE Auth Failed: {e}")

# --- ML ENGINE (Same as before) ---
class AgriCreditEngine:
    def __init__(self):
        self.model = MultiOutputRegressor(RandomForestRegressor(n_estimators=100, random_state=42))
        self._train_model()

    def _train_model(self):
        n = 3000
        X = pd.DataFrame({
            'ndvi': np.random.uniform(0.1, 0.9, n),       
            'rainfall': np.random.uniform(100, 1500, n),  
            'area': np.random.uniform(1.0, 15.0, n)       
        })
        optimal_rain = 600
        tolerance = 200000 
        water_factor = np.exp(-((X['rainfall'] - optimal_rain)**2) / tolerance)
        ndvi_factor = X['ndvi'] ** 1.5  
        base_yield_per_ha = 4.5
        predicted_yield_t = X['area'] * base_yield_per_ha * water_factor * ndvi_factor
        
        noise = np.random.normal(0, 0.5, n)
        predicted_yield_t += noise
        predicted_yield_t = predicted_yield_t.clip(lower=0) 

        crop_value = predicted_yield_t * 300 
        loan_amount = crop_value * 0.60
        base_rate = 8.0
        risk_penalty = (1.0 - water_factor) * 10.0  
        interest_rate = base_rate + risk_penalty
        interest_rate = interest_rate.clip(lower=8.0, upper=18.0)

        y = pd.DataFrame({
            'yield_tons': predicted_yield_t, 
            'loan_usd': loan_amount, 
            'rate_pct': interest_rate
        })
        self.model.fit(X, y)

    def predict(self, ndvi, rainfall, area_ha, livestock_value):
        if ndvi is None: ndvi = 0.4
        if rainfall is None: rainfall = 800.0

        input_df = pd.DataFrame([[ndvi, rainfall, area_ha]], columns=['ndvi', 'rainfall', 'area'])
        res = self.model.predict(input_df)[0]
        
        livestock_loan_limit = livestock_value * 0.80
        total_loan = res[1] + livestock_loan_limit

        return {
            'yield_tons': round(res[0], 2),
            'loan_usd': round(total_loan, 2),
            'rate_pct': round(res[2], 2),
            'livestock_collateral': livestock_loan_limit,
            'base_loan_agri': round(res[1], 2)
        }

engine = AgriCreditEngine()

# --- ENDPOINTS ---
@app.route('/', methods=['GET'])
def home():
    return "<h1>✅ Backend Online</h1>"

@app.route('/analyze-farm', methods=['POST'])
def analyze_farm():
    try:
        print("\n" + "="*50)
        print("🚀 STARTING ANALYSIS...")
        
        data = request.json
        farm_id = data.get('farm_id')
        print(f"1️⃣  Received Request for Farm ID: {farm_id}")

        # --- CHECK 1: FETCH DATA ---
        response = supabase.table('farms').select("*").eq('id', farm_id).execute()
        
        if not response.data:
            print("❌ ERROR: Farm ID not found in Supabase!")
            return jsonify({"status": "error", "message": "Farm not found"}), 404
        
        farm_record = response.data[0]
        print(f"2️⃣  Found Farm: {farm_record.get('farm_name')}")
        
        geometry = farm_record.get('location_data') 
        if not geometry:
            print("❌ ERROR: No 'location_data' (Geometry) in Database for this farm.")
            return jsonify({"status": "error", "message": "No geometry found"}), 400
            
        print(f"3️⃣  Location Data Found: {str(geometry)[:50]}...") # Print first 50 chars

        # --- CHECK 2: SATELLITE ANALYSIS ---
        print("🛰️  Contacting Google Earth Engine...")
        coords = geometry['coordinates'][0]
        roi = ee.Geometry.Polygon(coords)
        
        # Calculate Area
        area_sq_meters = roi.area(maxError=1).getInfo()
        area_ha = area_sq_meters / 10000.0
        area_acres = area_ha * 2.47105 
        print(f"4️⃣  Calculated Area: {area_acres:.2f} Acres")

        # Fetch NDVI
        ndvi_val = 0.45 # Default safety
        s2 = ee.ImageCollection("COPERNICUS/S2_SR")\
            .filterBounds(roi)\
            .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 20))\
            .sort('system:time_start', False)\
            .first()
        
        s2_info = s2.getInfo()
        if s2_info:
            print("   ✅ Sentinel-2 Image Acquired")
            ndvi_img = s2.normalizedDifference(['B8', 'B4']).rename('NDVI')
            stats = ndvi_img.reduceRegion(ee.Reducer.mean(), roi, 10, maxPixels=1e9).getInfo()
            if stats and stats.get('NDVI'):
                ndvi_val = stats.get('NDVI')
        else:
            print("   ⚠️ No clear satellite image found. Using default.")

        # Fetch Rainfall (Simplified for speed)
        rainfall_mm = 850.0 
        
        print(f"5️⃣  Satellite Results -> NDVI: {ndvi_val:.2f}, Rain: {rainfall_mm}")

        # --- CHECK 3: AI PREDICTION ---
        livestock_count = farm_record.get('livestock_count', 0) or 0
        livestock_type = farm_record.get('livestock_type', 'None')
        asset_vals = {'None': 0, 'Cattle': 600, 'Buffalo': 700, 'Goats/Sheep': 150, 'Poultry': 10}
        l_val = asset_vals.get(livestock_type, 0) * livestock_count
        
        prediction = engine.predict(ndvi_val, rainfall_mm, area_ha, l_val)

        full_analysis = {
            "metrics": {
                "ndvi": round(ndvi_val, 2),
                "rainfall": round(rainfall_mm, 1),
                "area_ha": round(area_ha, 2)
            },
            "financials": prediction,
            "agronomy": {
                "recommendation": "Optimal Growth" if ndvi_val > 0.5 else "Nutrient Deficiency Suspected"
            }
        }

        # --- CHECK 4: UPDATE DATABASE ---
        print("💾  Attempting to Save to Supabase 'analysis_result' column...")
        
        update_response = supabase.table('farms').update({
            "status": "analyzed",
            "total_acres": round(area_acres, 2),
            "analysis_result": full_analysis # <--- WRITING TO THIS COLUMN
        }).eq('id', farm_id).execute()

        # Check if Supabase actually updated it
        if update_response.data:
            print("✅  SUCCESS! Database Updated.")
        else:
            print("⚠️  WARNING: Database returned no data (Update might have failed silently).")

        print("="*50 + "\n")
        return jsonify({"status": "success", "data": full_analysis})

    except Exception as e:
        import traceback
        traceback.print_exc()
        print(f"❌ CRITICAL ERROR: {str(e)}")
        return jsonify({"status": "error", "message": str(e)}), 500

if __name__ == '__main__':
    app.run(port=5000, debug=True)