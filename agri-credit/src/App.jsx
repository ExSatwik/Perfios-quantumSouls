import React, { useState, useEffect } from 'react';
import { 
  Sprout, Coins, Search, ChevronRight, BarChart3, 
  Activity, Droplets, Sun, FileText, AlertTriangle, 
  Map as MapIcon, Layers, CheckCircle2, X, PlusCircle, LogOut 
} from 'lucide-react';

import { supabase } from './supabaseClient';
import { getUserProfile, signOutUser } from './services/authService';
import { fetchFarms } from './services/farmService';
import FarmMapViewer from './components/FarmMapViewer';
import AIAnalysisPanel from './components/AIAnalysisPanel';
import MetricCard from './components/MetricCard';
import AddFarmForm from './components/AddFarmForm';
import AuthPage from './components/AuthPage';

const App = () => {
  // --- 1. ALL HOOKS MUST BE AT THE TOP ---
  
  // Session State
  const [session, setSession] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // App State
  const [selectedFarm, setSelectedFarm] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddFarm, setShowAddFarm] = useState(false);
  const [farms, setFarms] = useState([]);

  // Function to Load Farms (Defined before effects)
  const loadFarms = async () => {
    try {
      const data = await fetchFarms();
      setFarms(data);
    } catch (error) {
      console.error("Failed to load farms", error);
    }
  };

  // Function to Fetch Profile
  const fetchProfile = async (userId) => {
    try {
      const profile = await getUserProfile(userId);
      setUserProfile(profile);
      await loadFarms(); // Load farms after profile
    } catch (error) {
      console.error('Error fetching data:', error);
      // Auto-logout if token expired
      if (error.message?.includes('JWT expired') || error.code === 'PGRST303') {
        await handleSignOut();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    setSession(null);
    setUserProfile(null);
    setFarms([]);
  };

  const handleFarmAdded = async () => {
    await loadFarms();
    setShowAddFarm(false);
    alert("Farm Dashboard Updated!");
  };

  // --- 2. EFFECTS (Still at the top, NO returns allowed before this point) ---

  useEffect(() => {
    // Check active session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) fetchProfile(session.user.id);
      else setLoading(false);
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) fetchProfile(session.user.id);
      else {
        setUserProfile(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // --- 3. CONDITIONAL RETURNS (Only allowed AFTER all hooks) ---

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-green-700 font-bold animate-pulse">Loading AgriCredit...</div>;
  }

  if (!session) {
    return <AuthPage onLoginSuccess={() => setLoading(true)} />;
  }

  // --- 4. MAIN RENDER ---

  const filteredFarms = farms.filter(f => 
    f.owner.toLowerCase().includes(searchTerm.toLowerCase()) ||
    f.location.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Navigation */}
      <nav className="bg-white border-b border-slate-200 px-6 py-4 flex justify-between items-center sticky top-0 z-50 shadow-sm">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => { setSelectedFarm(null); setShowAddFarm(false); }}>
          <div className="bg-green-600 text-white p-1.5 rounded-lg">
            <Sprout size={20} />
          </div>
          <span className="font-bold text-xl text-slate-800 hidden sm:block">AgriCredit</span>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="flex flex-col text-right hidden sm:block">
             <span className="text-xs font-bold text-slate-800">{userProfile?.full_name || 'User'}</span>
             <span className="text-[10px] text-slate-500 uppercase">{userProfile?.role || 'Guest'}</span>
          </div>
          <button 
            onClick={handleSignOut}
            className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
            title="Sign Out"
          >
            <LogOut size={20} />
          </button>
        </div>
      </nav>

      <div className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: LIST / SEARCH */}
        <div className={`lg:col-span-4 ${selectedFarm || showAddFarm ? 'hidden lg:block' : 'block'}`}>
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden h-[calc(100vh-120px)] flex flex-col">
            <div className="p-4 border-b border-slate-100">
              <div className="flex justify-between items-center mb-4">
                <h2 className="font-bold text-slate-800">
                  {userProfile?.role === 'lender' ? 'Loan Applicants' : 'My Fields'}
                </h2>
                
                {userProfile?.role === 'farmer' && (
                  <button 
                    onClick={() => { setShowAddFarm(true); setSelectedFarm(null); }}
                    className="flex items-center gap-1 text-xs bg-green-600 text-white px-3 py-1.5 rounded-full hover:bg-green-700 transition-colors shadow-sm"
                  >
                    <PlusCircle size={14} /> Add New Field
                  </button>
                )}
              </div>
              
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
                <input 
                  type="text" 
                  placeholder="Search farms..." 
                  className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500 transition-shadow"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>

            <div className="overflow-y-auto flex-1 p-2 space-y-2">
              {filteredFarms.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-sm">No farms found.</div>
              ) : (
                filteredFarms.map(farm => (
                  <div 
                    key={farm.id}
                    onClick={() => { setSelectedFarm(farm); setShowAddFarm(false); }}
                    className={`p-4 rounded-lg cursor-pointer transition-all border ${
                      selectedFarm?.id === farm.id 
                        ? 'bg-green-50 border-green-200 ring-1 ring-green-500' 
                        : 'bg-white border-transparent hover:bg-slate-50 hover:border-slate-200'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-bold text-slate-800">{farm.owner}</h3>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                        farm.financials.riskLevel === 'Low' ? 'bg-green-100 text-green-700' :
                        farm.financials.riskLevel === 'Medium' ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'
                      }`}>
                        {farm.financials.riskLevel} Risk
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-slate-500">
                      <span className="flex items-center gap-1"><MapIcon size={12} /> {farm.location}</span>
                      <span className="flex items-center gap-1"><Layers size={12} /> {farm.size} Ac</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: MAIN CONTENT AREA */}
        <div className={`lg:col-span-8 ${!selectedFarm && !showAddFarm ? 'hidden lg:block' : 'block'}`}>
          
          {/* CONDITION 1: SHOW ADD FARM FORM */}
          {showAddFarm ? (
             <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm animate-in slide-in-from-right-4 duration-300">
               <div className="flex items-center gap-3 lg:hidden mb-4">
                 <button 
                   onClick={() => setShowAddFarm(false)}
                   className="p-2 bg-white border border-slate-200 rounded-full text-slate-600"
                 >
                   <ChevronRight size={20} className="rotate-180" />
                 </button>
                 <span className="font-bold text-slate-800">Back to List</span>
               </div>
               
               <AddFarmForm 
                 currentUser={{ id: session.user.id, name: userProfile?.full_name }} 
                 onFarmAdded={handleFarmAdded}
               />
             </div>
          ) : 
          
          /* CONDITION 2: SHOW SELECTED FARM DETAILS */
          selectedFarm ? (
            <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
              {/* Header with Back Button Mobile */}
              <div className="flex items-center gap-3 lg:hidden mb-4">
                <button 
                  onClick={() => setSelectedFarm(null)}
                  className="p-2 bg-white border border-slate-200 rounded-full text-slate-600"
                >
                  <ChevronRight size={20} className="rotate-180" />
                </button>
                <span className="font-bold text-slate-800">Back to List</span>
              </div>

              {/* FARM TITLE HEADER */}
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                    {selectedFarm.owner}'s Land
                    {selectedFarm.metrics.ndvi > 0.7 && <CheckCircle2 size={20} className="text-green-500" />}
                  </h2>
                  <p className="text-slate-500 text-sm flex items-center gap-2 mt-1">
                    <MapIcon size={14} /> {selectedFarm.location} • {selectedFarm.size} Acres • Crop: <span className="text-slate-800 font-semibold">{selectedFarm.crop}</span>
                  </p>
                </div>
                {userProfile?.role === 'lender' && (
                   <div className="flex gap-2">
                     <button className="px-4 py-2 bg-red-50 text-red-600 rounded-lg text-sm font-semibold hover:bg-red-100 border border-red-200">Reject</button>
                     <button className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-semibold hover:bg-green-700 shadow-lg shadow-green-200">Approve Loan</button>
                   </div>
                )}
              </div>

              {/* GRID: MAP & AI INSIGHTS */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-auto md:h-96">
                <FarmMapViewer farm={selectedFarm} />
                <AIAnalysisPanel farm={selectedFarm} />
              </div>

              {/* METRICS ROW */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <MetricCard 
                  label="Vegetation (NDVI)" 
                  value={selectedFarm.metrics.ndvi} 
                  subtext="Healthy: > 0.5" 
                  icon={Activity} 
                  color="bg-emerald-500" 
                />
                <MetricCard 
                  label="Soil Moisture" 
                  value={selectedFarm.metrics.soilMoisture} 
                  subtext="Surface 5cm" 
                  icon={Droplets} 
                  color="bg-blue-500" 
                />
                <MetricCard 
                  label="Land Temp (LST)" 
                  value={`${selectedFarm.metrics.lst}°C`} 
                  subtext="Avg for Month" 
                  icon={Sun} 
                  color="bg-orange-500" 
                />
                <MetricCard 
                  label="Credit Score" 
                  value={selectedFarm.financials.creditScore} 
                  subtext="AI Calculated" 
                  icon={FileText} 
                  color="bg-indigo-500" 
                />
              </div>

              {/* BOTTOM: WEATHER & ADVICE */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-2 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                  <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <BarChart3 size={18} className="text-slate-400" /> Historical Performance
                  </h3>
                  <div className="h-48 flex items-end justify-between gap-2 px-2">
                    {[65, 59, 80, 81, 56, 95, 85].map((h, i) => (
                      <div key={i} className="w-full flex flex-col justify-end group">
                        <div 
                          className="w-full bg-slate-100 rounded-t-md hover:bg-green-200 transition-all relative group-hover:shadow-md"
                          style={{ height: `${h}%` }}
                        >
                           <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-xs py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                             {h}% Yield
                           </div>
                        </div>
                        <div className="text-center text-[10px] text-slate-400 mt-2">20{17+i}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-orange-50 p-6 rounded-xl border border-orange-100">
                  <h3 className="font-bold text-orange-900 mb-4 flex items-center gap-2">
                    <AlertTriangle size={18} /> Critical Alerts
                  </h3>
                  <div className="space-y-3">
                    <div className="bg-white p-3 rounded-lg text-sm text-slate-600 border border-orange-100 shadow-sm">
                      <div className="font-semibold text-orange-600 mb-1">Water Stress</div>
                      Rainfall deficit of {selectedFarm.metrics.rainfallDeficit} vs average. Irrigation advised.
                    </div>
                    <div className="bg-white p-3 rounded-lg text-sm text-slate-600 border border-orange-100 shadow-sm">
                      <div className="font-semibold text-orange-600 mb-1">Soil Health</div>
                      Nitrogen levels declining. {selectedFarm.fertility.recommendation}.
                    </div>
                  </div>
                </div>
              </div>

            </div>
          ) : (
            /* EMPTY STATE */
            <div className="h-full flex flex-col items-center justify-center text-slate-400 p-8 text-center border-2 border-dashed border-slate-200 rounded-xl">
              <div className="bg-slate-50 p-4 rounded-full mb-4">
                <Search size={32} className="text-slate-300" />
              </div>
              <h3 className="text-lg font-semibold text-slate-600">Select a Farm</h3>
              <p className="max-w-xs mt-2">Choose a farm from the list to generate a comprehensive Transparency Report.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default App;