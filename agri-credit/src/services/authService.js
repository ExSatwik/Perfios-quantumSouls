import { supabase } from '../supabaseClient';

// 1. SIGN UP (The "Link" happens here)
export const signUpUser = async (email, password, role, fullName) => {
  // A. Create the Auth User (Supabase handles encryption)
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password,
  });

  if (authError) throw authError;

  // B. Create the Public Profile (The Link: authData.user.id === profiles.id)
  if (authData.user) {
    const { error: profileError } = await supabase
      .from('profiles')
      .insert([
        { 
          id: authData.user.id, // <--- CRITICAL: LINKING THE IDs
          email: email, 
          role: role, 
          full_name: fullName 
        }
      ]);

    if (profileError) throw profileError;
  }

  return authData;
};

// 2. LOG IN
export const signInUser = async (email, password) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  
  if (error) throw error;
  return data;
};

// 3. LOG OUT
export const signOutUser = async () => {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
};

// 4. GET CURRENT USER PROFILE (To know if they are Farmer or Lender)
export const getUserProfile = async (userId) => {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) throw error;
  return data;
};