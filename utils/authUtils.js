import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabase';

// Ensure WebBrowser redirects properly after authentication
WebBrowser.maybeCompleteAuthSession();

// Storage keys
const USER_TOKEN_KEY = 'oppline_user_token';
const USER_INFO_KEY = 'oppline_user_info';

/**
 * Hook to handle Google authentication
 */
export const useGoogleAuth = () => {
  // ⚠️ Define your client IDs directly here instead of using process.env
  // You'll need to replace these with your actual client IDs
  const [request, response, promptAsync] = Google.useAuthRequest({
    expoClientId: 'YOUR_EXPO_CLIENT_ID',
    iosClientId: 'YOUR_IOS_CLIENT_ID',
    androidClientId: 'YOUR_ANDROID_CLIENT_ID', // This is required for Android
    webClientId: 'YOUR_WEB_CLIENT_ID',
  });

  return {
    request,
    response,
    promptAsync,
  };
};

/**
 * Save user authentication data to storage
 */
export const saveUserAuth = async (token, userInfo) => {
  try {
    await AsyncStorage.setItem(USER_TOKEN_KEY, token);
    await AsyncStorage.setItem(USER_INFO_KEY, JSON.stringify(userInfo));
    return true;
  } catch (error) {
    console.error('Error saving user auth data:', error);
    return false;
  }
};

/**
 * Get stored user authentication data
 */
export const getUserAuth = async () => {
  try {
    const token = await AsyncStorage.getItem(USER_TOKEN_KEY);
    const userInfoString = await AsyncStorage.getItem(USER_INFO_KEY);
    
    if (!token || !userInfoString) {
      return null;
    }
    
    const userInfo = JSON.parse(userInfoString);
    return { token, userInfo };
  } catch (error) {
    console.error('Error retrieving user auth data:', error);
    return null;
  }
};

/**
 * Log out user by clearing stored auth data
 */
export const logoutUser = async () => {
  try {
    await AsyncStorage.removeItem(USER_TOKEN_KEY);
    await AsyncStorage.removeItem(USER_INFO_KEY);
    return true;
  } catch (error) {
    console.error('Error during logout:', error);
    return false;
  }
};

/**
 * Check if user is authenticated
 */
export const isAuthenticated = async () => {
  const authData = await getUserAuth();

  if (authData?.token) {
    return true;
  }

  const legacyToken = await AsyncStorage.getItem('userToken');
  if (legacyToken) {
    return true;
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();

  return !!session?.access_token;
};

/**
 * Process Google authentication response
 */
export const handleGoogleResponse = async (response) => {
  if (response?.type === 'success') {
    const { authentication } = response;
    
    // In a real app, you would fetch user info from Google
    const userInfo = await fetchGoogleUserInfo(authentication.accessToken);
    
    // Save the token and user info
    await saveUserAuth(authentication.accessToken, userInfo);
    
    return {
      success: true,
      userInfo
    };
  }
  
  return {
    success: false,
    error: 'Authentication failed'
  };
};

/**
 * Fetch user info from Google using the access token
 */
const fetchGoogleUserInfo = async (accessToken) => {
  try {
    const response = await fetch('https://www.googleapis.com/userinfo/v2/me', {
      headers: { Authorization: `Bearer ${accessToken}` }
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch user info from Google');
    }
    
    return await response.json();
  } catch (error) {
    console.error('Error fetching Google user info:', error);
    
    // Return minimal mock data for demonstration
    // In a real app, you would handle this error properly
    return {
      id: 'unknown',
      email: 'unknown@example.com',
      name: 'Unknown User',
      picture: null
    };
  }
};
