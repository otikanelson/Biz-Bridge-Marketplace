// frontend/src/api/search.js
import axios from 'axios';
import { API_URL } from './config';

// Search services for customers (uses the search endpoint)
export const searchServices = async (searchParams) => {
  try {
    
    const response = await axios.get(`${API_URL}/services/search`, {
      params: {
        category: searchParams.jobCategory || searchParams.category,
        location: searchParams.location,
        search: searchParams.search,
        page: searchParams.page || 1,
        limit: searchParams.limit || 12,
        sort: searchParams.sort || 'newest'
      }
    });
    
    return response.data;
  } catch (error) {
    console.error('🔍 Search error:', error);
    throw error.response?.data || { message: 'Search failed' };
  }
};

// Get all services (for browse all/homepage)
export const getAllServices = async (params = {}) => {
  try {
    
    const response = await axios.get(`${API_URL}/services`, { 
      params: {
        page: params.page || 1,
        limit: params.limit || 12,
        sort: params.sort || 'newest',
        ...params
      }
    });
    
    return response.data;
  } catch (error) {
    console.error('📋 Error fetching services:', error);
    throw error.response?.data || { message: 'Failed to fetch services' };
  }
};

// Get featured services (for homepage)
export const getFeaturedServices = async (limit = 6) => {
  try {
    
    const response = await axios.get(`${API_URL}/services/featured`, {
      params: { limit }
    });
    
    return response.data;
  } catch (error) {
    console.error('⭐ Error fetching featured services:', error);
    throw error.response?.data || { message: 'Failed to fetch featured services' };
  }
};

// Get services by category
export const getServicesByCategory = async (category, params = {}) => {
  try {
    
    const response = await axios.get(`${API_URL}/services`, {
      params: {
        category,
        page: params.page || 1,
        limit: params.limit || 12,
        sort: params.sort || 'newest',
        ...params
      }
    });
    
    return response.data;
  } catch (error) {
    console.error('🏷️ Error fetching category services:', error);
    throw error.response?.data || { message: 'Failed to fetch category services' };
  }
};

// Get services by location
export const getServicesByLocation = async (location, params = {}) => {
  try {
    
    const response = await axios.get(`${API_URL}/services`, {
      params: {
        location,
        page: params.page || 1,
        limit: params.limit || 12,
        sort: params.sort || 'newest',
        ...params
      }
    });
    
    return response.data;
  } catch (error) {
    console.error('📍 Error fetching location services:', error);
    throw error.response?.data || { message: 'Failed to fetch location services' };
  }
};

// Advanced search with multiple filters
export const advancedSearch = async (filters) => {
  try {
    
    const response = await axios.get(`${API_URL}/services/search`, {
      params: {
        category: filters.category,
        location: filters.location,
        search: filters.search,
        minPrice: filters.minPrice,
        maxPrice: filters.maxPrice,
        sortBy: filters.sortBy || 'newest',
        page: filters.page || 1,
        limit: filters.limit || 12
      }
    });
    
    return response.data;
  } catch (error) {
    console.error('🔎 Advanced search error:', error);
    throw error.response?.data || { message: 'Advanced search failed' };
  }
};