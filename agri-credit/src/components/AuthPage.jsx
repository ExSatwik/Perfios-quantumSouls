import React, { useState } from 'react';
import { Sprout, Loader2 } from 'lucide-react';
import { signUpUser, signInUser } from '../services/authService';

const AuthPage = ({ onLoginSuccess }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('farmer'); // Default role

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (isLogin) {
        // Handle Login
        await signInUser(email, password);
      } else {
        // Handle Signup
        await signUpUser(email, password, role, fullName);
        alert("Account created! Please check your email to verify (if enabled) or login.");
      }
      // Notify parent component to refresh state
      if (onLoginSuccess) onLoginSuccess();
      
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
      <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md border border-slate-100">
        
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex p-3 bg-green-100 rounded-full mb-3 text-green-700">
            <Sprout size={32} />
          </div>
          <h1 className="text-2xl font-bold text-slate-800">AgriCredit</h1>
          <p className="text-slate-500 text-sm">
            {isLogin ? 'Welcome back, partner' : 'Join the transparent future'}
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-4 p-3 bg-red-50 text-red-600 text-sm rounded-lg border border-red-100">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Sign Up Fields */}
          {!isLogin && (
            <>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Full Name</label>
                <input 
                  type="text" 
                  required
                  className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">I am a...</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole('farmer')}
                    className={`p-2 rounded-lg text-sm font-semibold border ${role === 'farmer' ? 'bg-green-100 border-green-500 text-green-800' : 'bg-slate-50 text-slate-600'}`}
                  >
                    Farmer
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('lender')}
                    className={`p-2 rounded-lg text-sm font-semibold border ${role === 'lender' ? 'bg-blue-100 border-blue-500 text-blue-800' : 'bg-slate-50 text-slate-600'}`}
                  >
                    Lender
                  </button>
                </div>
              </div>
            </>
          )}

          {/* Common Fields */}
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Email Address</label>
            <input 
              type="email" 
              required
              className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Password</label>
            <input 
              type="password" 
              required
              minLength={6}
              className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className="w-full bg-green-700 hover:bg-green-800 text-white py-3 rounded-xl font-bold transition-colors flex justify-center items-center gap-2"
          >
            {loading && <Loader2 className="animate-spin" size={18} />}
            {isLogin ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <div className="mt-6 text-center text-sm">
          <span className="text-slate-500">
            {isLogin ? "Don't have an account? " : "Already have an account? "}
          </span>
          <button 
            onClick={() => setIsLogin(!isLogin)}
            className="font-bold text-green-700 hover:underline"
          >
            {isLogin ? 'Sign Up' : 'Log In'}
          </button>
        </div>

      </div>
    </div>
  );
};

export default AuthPage;