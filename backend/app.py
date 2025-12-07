import os
import json
from flask import Flask, request, jsonify
from flask_cors import CORS
import ee

app = Flask(__name__)
CORS(app) # Allow React to talk to Python

# --- 1. INITIALIZE GOOGLE EARTH ENGINE ---
try:
    # Point to your downloaded service account key
    # In production, use environment variables!
    ee.Initialize(ee.ServiceAccountCredentials(
        'your-service-account-email@project-id.iam.gserviceaccount.com', 
        './gee-key.json'
    ))
    GEE_AVAILABLE = True
    print("✅ Google Earth Engine Initialized")
except Exception as e:
    GEE_AVAILABLE = False
    print(f"⚠️ GEE Init Failed: {e}. Running in Simulation Mode.")

# --- 2. THE AI/ML CREDIT MODEL ---
def calculate_credit_score(ndvi, ndwi, size_acres, requested_loan):
    """
    A heuristic model (Rule-based AI) to determine loan eligibility.
    In real life, this would be a trained sklearn/TensorFlow model loaded from a .pkl file.
    """
    base_score = 600
    
    # NDVI Factor (Vegetation Health)
    if ndvi > 0.6: base_score += 100
    elif ndvi > 0.4: base_score += 50
    else: base_score -= 50
    
    # Water Stress Factor
    if ndwi < -0.1: base_score += 50 # Good water retention
    
    # Loan to Value Logic
    estimated_yield_value = size_acres * 40000 # Approx ₹40k per acre
    risk_ratio = requested_loan / estimated_yield_value
    
    if risk_ratio > 0.8: base_score -= 100 # High risk
    
    # Cap score
    return min(max(base_score, 300), 850)

# --- 3. THE ANALYZE ENDPOINT ---
@app.route('/analyze', methods=['POST'])
def analyze_farm():
    data = request.json
    geometry = data.get('geometry') # GeoJSON Polygon
    loan_amount = float(data.get('loanAmount'))
    loan_duration = int(data.get('duration')) # Months
    
    coords = geometry['coordinates'][0] # Extract list of [long, lat]

    metrics = {}

    if GEE_AVAILABLE:
        # --- REAL SATELLITE DATA FETCHING ---
        # 1. Define Area of Interest (AOI)
        aoi = ee.Geometry.Polygon(coords)
        
        # 2. Fetch Sentinel-2 Collection (Low Cloud Cover)
        s2 = ee.ImageCollection('COPERNICUS/S2_SR') \
            .filterBounds(aoi) \
            .filterDate('2023-01-01', '2023-12-31') \
            .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 20)) \
            .median()
            
        # 3. Calculate Bands
        ndvi = s2.normalizedDifference(['B8', 'B4']).rename('NDVI')
        ndwi = s2.normalizedDifference(['B3', 'B8']).rename('NDWI')
        
        # 4. Reduce to Region (Get average for this farm)
        stats = s2.addBands([ndvi, ndwi]).reduceRegion(
            reducer=ee.Reducer.mean(),
            geometry=aoi,
            scale=10
        ).getInfo()
        
        metrics = {
            'ndvi': round(stats.get('NDVI', 0), 2),
            'ndwi': round(stats.get('NDWI', 0), 2),
            'lst': 28.5, # LST requires Landsat, simplifying for Sentinel-2
        }
    else:
        # --- SIMULATION FALLBACK (If GEE fails/no key) ---
        import random
        metrics = {
            'ndvi': round(0.4 + random.random() * 0.4, 2),
            'ndwi': round(-0.2 + random.random() * 0.3, 2),
            'lst': round(25 + random.random() * 10, 1)
        }

    # --- RUN CREDIT LOGIC ---
    # Calculate Area approx from coords (simplified)
    # In production use 'shapely' library for precise area
    estimated_acres = 5.5 
    
    credit_score = calculate_credit_score(metrics['ndvi'], metrics['ndwi'], estimated_acres, loan_amount)
    
    interest_rate = 12.0
    if credit_score > 750: interest_rate = 8.5
    elif credit_score > 650: interest_rate = 10.5
    
    max_loan = estimated_acres * 35000 * (metrics['ndvi'] / 0.5)

    return jsonify({
        "status": "success",
        "metrics": metrics,
        "financials": {
            "creditScore": int(credit_score),
            "interestRate": f"{interest_rate}%",
            "maxLoanCap": int(max_loan),
            "riskLevel": "Low" if credit_score > 700 else "High"
        },
        "agronomy": {
            "suitableCrops": ["Wheat", "Mustard"] if metrics['ndvi'] > 0.5 else ["Millets", "Pulses"],
            "soilHealth": "Optimal" if metrics['ndvi'] > 0.6 else "Needs Nitrogen"
        }
    })

if __name__ == '__main__':
    app.run(port=5000, debug=True)
