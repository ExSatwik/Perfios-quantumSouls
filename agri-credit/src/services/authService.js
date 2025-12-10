import { supabase } from '../supabaseClient';

// --- 1. SIGN UP ---
export const signUpUser = async (email, password, fullName, role) => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
        role: role, // 'farmer' or 'lender'
      },
    },
  });
  return { data, error };
};

// --- 2. SIGN IN ---
export const signInUser = async (email, password) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  return { data, error };
};

// --- 3. SIGN OUT ---
export const signOutUser = async () => {
  const { error } = await supabase.auth.signOut();
  return { error };
};

// --- 4. GET PROFILE (Safe Version) ---
export const getUserProfile = async (userId) => {
  try {
    // We use .maybeSingle() instead of .single()
    // .single() crashes if 0 rows found. .maybeSingle() returns null (Safe!)
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      // If it's a connection error, log it but don't break the app
      console.error("Supabase Profile Error:", error);
      return { id: userId, full_name: "Guest User", role: "farmer" };
    }

    // If data is null (User exists in Auth but not in Profiles table yet)
    if (!data) {
        console.warn("Profile missing in DB. Using fallback.");
        return { id: userId, full_name: "New User", role: "farmer" };
    }

    return data;
    
  } catch (err) {
    console.error("Unexpected Auth Error:", err);
    return { id: userId, full_name: "Error User", role: "farmer" };
  }
};