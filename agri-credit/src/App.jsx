import React, { useState, useEffect } from 'react';
import { 
  Sprout, Coins, Search, ChevronRight, BarChart3, 
  Activity, Droplets, Sun, AlertTriangle, 
  Map as MapIcon, Layers, CheckCircle2, LogOut, PlusCircle 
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
  // --- STATE ---
  const [session, setSession] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // App State
  const [selectedFarm, setSelectedFarm] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddFarm, setShowAddFarm] = useState(false);
  const [farms, setFarms] = useState([]);

  // --- ACTIONS ---

  const loadFarms = async () => {
    try {
      console.log("🚜 Fetching farms...");
      const data = await fetchFarms();
      setFarms(data);
      
      // Update selected farm if it exists
      if (selectedFarm) {
          const updatedSelected = data.find(f => f.id === selectedFarm.id);
          if (updatedSelected) setSelectedFarm(updatedSelected);
      }
    } catch (error) {
      console.error("❌ Failed to load farms", error);
    }
  };

  const fetchProfile = async (userId) => {
    try {
      console.log("👤 Fetching profile for:", userId);
      const profile = await getUserProfile(userId);
      setUserProfile(profile);
      await loadFarms();
    } catch (error) {
      console.error('❌ Error fetching profile:', error);
      // If profile fails, try to load farms anyway
      await loadFarms();
    } finally {
      // CRITICAL: Always turn off loading!
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    setSession(null);
    setUserProfile(null);
    setFarms([]);
  };

  // --- NEW: HANDLE LOAN DECISIONS ---

  const handleApproveLoan = async (farmId) => {
    try {
      if (!confirm("Are you sure you want to APPROVE this loan?")) return;

      // 1. Update Supabase
      const { error } = await supabase
        .from('farms')
        .update({ status: 'approved' }) // Change status to approved
        .eq('id', farmId);

      if (error) throw error;

      // 2. Update UI instantly (Remove from list)
      setFarms(currentFarms => currentFarms.filter(f => f.id !== farmId));
      setSelectedFarm(null); // Close the detail view
      alert("Loan Approved Successfully!");

    } catch (error) {
      console.error("Error approving loan:", error);
      alert("Failed to approve loan.");
    }
  };

  const handleRejectLoan = async (farmId) => {
    try {
      if (!confirm("Reject this loan application?")) return;

      const { error } = await supabase
        .from('farms')
        .update({ status: 'rejected' })
        .eq('id', farmId);

      if (error) throw error;

      setFarms(currentFarms => currentFarms.filter(f => f.id !== farmId));
      setSelectedFarm(null);
      alert("Loan Rejected.");

    } catch (error) {
      console.error("Error rejecting loan:", error);
    }
  };
  // --- EFFECTS ---

  useEffect(() => {
    // 1. Initial Session Check
    const initSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setSession(session);
      if (session) {
        await fetchProfile(session.user.id);
      } else {
        setLoading(false);
      }
    };

    initSession();

    // 2. Auth Listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) {
        // If we just logged in, fetch profile
        if (!userProfile) fetchProfile(session.user.id);
      } else {
        setUserProfile(null);
      }
    });

    // 3. Polling Interval (Updates Pending -> Analyzed)
    const interval = setInterval(() => {
        if (session) loadFarms();
    }, 5000); // 5 seconds is safer than 2s to prevent lag

    return () => {
        subscription.unsubscribe();
        clearInterval(interval);
    };
  }, []); // <--- EMPTY DEPENDENCY ARRAY (Fixes the loop)

  // --- RENDER ---

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-green-700 font-bold animate-pulse">Loading ARIS...</div>;
  }

  if (!session) {
    return <AuthPage onLoginSuccess={() => setLoading(true)} />;
  }

  const filteredFarms = farms.filter(f => 
    (f.owner || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
    (f.location || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Inside App.jsx, before return (...)


    const handleFarmAdded = async () => {
      console.log("Farm added! Refreshing list...");
      
      // 1. Close the modal (assuming you have a state for this)
      setActiveTab('dashboard'); // or setShowAddFarmModal(false);
      
      // 2. Refresh the list of farms (if you have a fetch function)
      if (typeof fetchFarms === 'function') {
        await fetchFarms(); 
      }
    };

    // --- End of addition ---

  

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Navigation */}
      <nav className="bg-white border-b border-slate-200 px-6 py-4 flex justify-between items-center sticky top-0 z-50 shadow-sm">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => { setSelectedFarm(null); setShowAddFarm(false); }}>
          <div className="bg-green-600 text-white p-1.5 rounded-lg">
            <Sprout size={20} />
          </div>
          <span className="font-bold text-xl text-slate-800 hidden sm:block">
            ARIS {userProfile?.role === 'lender' ? '(Lender Portal)' : ''}
          </span>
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

      {/* Main Layout */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: LIST */}
        <div className={`lg:col-span-4 ${selectedFarm || showAddFarm ? 'hidden lg:block' : 'block'}`}>
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden h-[calc(100vh-120px)] flex flex-col">
            <div className="p-4 border-b border-slate-100">
              <div className="flex justify-between items-center mb-4">
                <h2 className="font-bold text-slate-800">
                  {userProfile?.role === 'lender' ? 'Loan Applicants' : 'My Fields'}
                </h2>
                {userProfile?.role !== 'lender' && (
                  <button 
                    onClick={() => { setShowAddFarm(true); setSelectedFarm(null); }}
                    className="flex items-center gap-1 text-xs bg-green-600 text-white px-3 py-1.5 rounded-full hover:bg-green-700 transition-colors shadow-sm"
                  >
                    <PlusCircle size={14} /> Add
                  </button>
                )}
              </div>
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
                <input 
                  type="text" 
                  placeholder="Search..." 
                  className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>

            <div className="overflow-y-auto flex-1 p-2 space-y-2">
              {filteredFarms.map(farm => (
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
                       farm.financials.riskLevel === 'High' ? 'bg-red-100 text-red-700' :
                       farm.financials.riskLevel === 'Medium' ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'
                    }`}>
                      {farm.financials.riskLevel}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-slate-500">
                    <span className="flex items-center gap-1"><MapIcon size={12} /> {farm.location}</span>
                    <span className="flex items-center gap-1"><Layers size={12} /> {farm.size} Ac</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: DETAILS */}
        <div className={`lg:col-span-8 ${!selectedFarm && !showAddFarm ? 'hidden lg:block' : 'block'}`}>
          {showAddFarm ? (
             <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                <div className="flex items-center gap-3 lg:hidden mb-4" onClick={() => setShowAddFarm(false)}>
                  <ChevronRight size={20} className="rotate-180" /> <span className="font-bold">Back</span>
                </div>
                <AddFarmForm currentUser={{ id: session.user.id, name: userProfile?.full_name }} onFarmAdded={handleFarmAdded} />
             </div>
          ) : selectedFarm ? (
            <div className="space-y-6">
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                 <div>
                   <div className="flex items-center gap-3 lg:hidden mb-2" onClick={() => setSelectedFarm(null)}>
                      <ChevronRight size={20} className="rotate-180" /> <span className="font-bold text-xs">Back</span>
                   </div>
                   <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                     {selectedFarm.owner}'s Land
                     {parseFloat(selectedFarm.metrics.ndvi) > 0.5 && <CheckCircle2 size={20} className="text-green-500" />}
                   </h2>
                   <p className="text-slate-500 text-sm mt-1">{selectedFarm.location} • {selectedFarm.size} Acres • {selectedFarm.crop}</p>
                 </div>
                 {userProfile?.role === 'lender' && (
                  <div className="flex gap-2">
                    <button 
                      onClick={() => handleRejectLoan(selectedFarm.id)}
                      className="px-4 py-2 bg-red-50 text-red-600 rounded-lg text-sm font-semibold hover:bg-red-100 border border-red-200 transition-colors"
                    >
                      Reject
                    </button>
                    <button 
                      onClick={() => handleApproveLoan(selectedFarm.id)}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-semibold hover:bg-green-700 shadow-lg shadow-green-200 transition-colors"
                    >
                      Approve Loan
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-auto md:h-96">
                <FarmMapViewer farm={selectedFarm} />
                <AIAnalysisPanel farm={selectedFarm} />
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <MetricCard label="Vegetation" value={selectedFarm.metrics.ndvi} subtext="Healthy: > 0.5" icon={<Activity size={20} />} color="bg-emerald-500" />
                <MetricCard label="Rainfall" value={`${selectedFarm.metrics.rainfall}mm`} subtext="Last 90 Days" icon={<Droplets size={20} />} color="bg-blue-500" />
                <MetricCard label="Land Temp" value={`${selectedFarm.metrics.lst}°C`} subtext="Avg for Month" icon={<Sun size={20} />} color="bg-orange-500" />
                <MetricCard label="Loan Cap" value={selectedFarm.financials.suggestedLoan} subtext="Risk Adjusted" icon={<Coins size={20} />} color="bg-indigo-500" />
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 p-8 text-center border-2 border-dashed border-slate-200 rounded-xl">
              <Search size={32} className="text-slate-300 mb-4" />
              <h3 className="text-lg font-semibold text-slate-600">Select a Farm</h3>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default App;