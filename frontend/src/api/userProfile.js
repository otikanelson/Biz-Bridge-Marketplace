import axios from 'axios';
import { API_URL } from './config';

// Helper function to get auth headers
const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// Get any user's profile by ID (context-aware: public or own)
export const getUserProfile = async (userId) => {
  try {
    
    const response = await axios.get(`${API_URL}/users/${userId}`, {
      headers: getAuthHeaders()
    });
    
    return response.data;
  } catch (error) {
    console.error('❌ Error fetching user profile:', error);
    throw error.response?.data || { message: 'Failed to fetch user profile' };
  }
};

// Get current user's own profile (always private/full data)
export const getMyProfile = async () => {
  try {
    
    const response = await axios.get(`${API_URL}/users/me/profile`, {
      headers: getAuthHeaders()
    });
    
    return response.data;
  } catch (error) {
    console.error('❌ Error fetching my profile:', error);
    throw error.response?.data || { message: 'Failed to fetch your profile' };
  }
};

// Update current user's profile
export const updateMyProfile = async (profileData) => {
  try {
    
    const response = await axios.put(`${API_URL}/users/me/profile`, profileData, {
      headers: {
        ...getAuthHeaders(),
        'Content-Type': 'application/json'
      }
    });
    
    return response.data;
  } catch (error) {
    console.error('❌ Error updating profile:', error);
    throw error.response?.data || { message: 'Failed to update profile' };
  }
};

// Upload profile image
export const uploadProfileImage = async (imageFile) => {
  try {
    
    const formData = new FormData();
    formData.append('profileImage', imageFile);
    
    const response = await axios.post(`${API_URL}/users/me/profile/image`, formData, {
      headers: {
        ...getAuthHeaders(),
        'Content-Type': 'multipart/form-data'
      }
    });
    
    return response.data;
  } catch (error) {
    console.error('❌ Error uploading profile image:', error);
    throw error.response?.data || { message: 'Failed to upload profile image' };
  }
};

// Get profile route recommendation based on context
export const getProfileRoute = (userId, currentUserId) => {
  if (!userId) return '/profile'; // Default to own profile
  if (userId === currentUserId) return '/profile'; // Own profile
  return `/user/${userId}`; // Other user's profile
};

// Determine if user can edit profile
export const canEditProfile = (profileUserId, currentUserId) => {
  return profileUserId === currentUserId;
};