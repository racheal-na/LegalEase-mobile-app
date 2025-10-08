import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// Base URL for your backend - handle different environments properly
const getBaseUrl = () => {
  // Use localhost for web development, IP address for native mobile
  // This ensures proper connectivity for both platforms
  if (Platform.OS === 'web') {
    return 'http://localhost:5001';
  }
  return 'http://192.168.8.100:5001';
};

const BASE_URL = getBaseUrl();

// Fallback URLs for different environments
const FALLBACK_URLS = [
  'http://localhost:5001',
  'http://127.0.0.1:5001',
  'http://192.168.8.100:5001'
];

// Create axios instance with default config
const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30000, // Increased timeout for mobile networks
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Request interceptor to add token to requests
api.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem('token');
      console.log('🔑 Token for request:', token ? 'Present' : 'Missing');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
        console.log('✅ Authorization header added to request');
      } else {
        console.log('⚠️ No token found - request will be unauthenticated');
      }
    } catch (error) {
      console.log('❌ Error getting token from storage:', error);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle responses and errors
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Token expired, remove from storage
      await AsyncStorage.removeItem('token');
    }
    return Promise.reject(error);
  }
);

// Auth services
export const authService = {
  // Client authentication
  clientSignup: (userData) => api.post('/clientAuth/signup', userData),
  clientLogin: (credentials) => api.post('/clientAuth/signin', credentials),
  clientLogout: () => api.post('/clientAuth/logout'),
  verifyClient: () => api.get('/clientAuth/verifyUser'),

  // Lawyer authentication
  lawyerSignup: (userData) => api.post('/lawyerAuth/signup', userData),
  lawyerLogin: (credentials) => api.post('/lawyerAuth/signin', credentials),
  lawyerLogout: () => api.post('/lawyerAuth/logout'),
  verifyLawyer: () => api.get('/lawyerAuth/verifyUser'),
};

// Network connectivity test
export const testConnection = async () => {
  try {
    // Test using the actual endpoint we know exists
    const response = await api.get('/lawyerProfile/getProfile', { timeout: 5000 });
    return response.status === 200;
  } catch (error) {
    console.log('Connection test failed:', error.message);
    return false;
  }
};

// Lawyer Profile services
export const lawyerProfileService = {
  createProfile: (profileData) => api.post('/lawyerProfile/createProfile', profileData),
  getProfile: (lawyerId) => api.get(`/lawyerProfile/getProfile/${lawyerId || ''}`),
  getProfileById: async (lawyerId) => {
    try {
      console.log('🔍 Fetching profile by ID:', lawyerId || 'current user');
      const url = lawyerId ? `/lawyerProfile/getProfileById/${lawyerId}` : '/lawyerProfile/getProfile';
      const response = await api.get(url);
      console.log('✅ Profile API Response:', response.status);
      return response;
    } catch (error) {
      console.error('❌ Profile fetch error:', {
        message: error.message,
        status: error.response?.status,
        data: error.response?.data
      });
      throw error;
    }
  },
  getAllProfiles: async () => {
    try {
      console.log('Making API call to:', `${BASE_URL}/lawyerProfile/getProfile`);
      const response = await api.get('/lawyerProfile/getProfile');
      console.log('API Response received:', response.status);
      return response;
    } catch (error) {
      console.error('API call failed:', error.message);
      throw error;
    }
  },
  updateProfile: (profileData) => api.put('/lawyerProfile/updateProfile', profileData),
  uploadProfileImage: (imageData) => {
    console.log('📤 Preparing image upload:', {
      hasUri: !!imageData.uri,
      hasFile: !!imageData.file,
      type: imageData.type,
      name: imageData.name,
      size: imageData.size
    });

    // Handle web files with base64 approach to avoid multer issues
    if (imageData.file && typeof window !== 'undefined') {
      console.log('🌐 Using web base64 upload approach');

      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = async () => {
          try {
            const base64Data = reader.result;
            console.log('🌐 File converted to base64, length:', base64Data.length);

            const uploadData = {
              imageData: base64Data,
              fileName: imageData.file.name,
              fileType: imageData.file.type,
              fileSize: imageData.file.size
            };

            console.log('🌐 Sending base64 upload data');
            const response = await api.post('/lawyerProfile/uploadProfileImageBase64', uploadData);
            resolve(response);
          } catch (error) {
            console.error('🌐 Base64 upload failed:', error);
            reject(error);
          }
        };
        reader.onerror = () => {
          console.error('🌐 File reading failed');
          reject(new Error('Failed to read file'));
        };
        reader.readAsDataURL(imageData.file);
      });
    }

    // Mobile files - use traditional FormData approach
    console.log('📱 Using mobile FormData upload approach');
    const formData = new FormData();

    formData.append('profileImage', {
      uri: imageData.uri,
      type: imageData.type || 'image/jpeg',
      name: imageData.name || 'profile.jpg',
    });

    console.log('📦 FormData created for mobile upload');

    return api.post('/lawyerProfile/uploadProfileImage', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: 30000,
    });
  },
};

// Available dates services
export const availabilityService = {
  createAvailability: (dateData) => api.post('/availableDate/setAvailableDate', dateData),
  getAvailability: async (lawyerId) => {
    try {
      // Debug token availability
      const token = await tokenUtils.getToken();
      console.log('Token available for availability request:', token ? 'Yes' : 'No');

      // If no lawyerId provided, fetch for the authenticated lawyer
      let url = '/availableDate/getAvailableDate'; // Use authenticated endpoint
      if (lawyerId) {
        url = `/availableDate/getAvailableDateForUser?lawyerId=${lawyerId}`;
        console.log('Fetching availability for lawyer:', lawyerId);
      } else {
        console.log('Fetching availability for authenticated lawyer');
      }

      const response = await api.get(url);
      console.log('Availability response:', response.status);
      console.log('Availability data:', response.data);
      return response;
    } catch (error) {
      console.error('Availability fetch error:', {
        message: error.message,
        status: error.response?.status,
        data: error.response?.data,
        url: error.config?.url
      });

      // If 404, it means no availability data exists for this lawyer
      if (error.response?.status === 404) {
        console.log('📅 No availability data found for this lawyer - returning empty array');
        return { data: [], status: 404 };
      }

      throw error;
    }
  },
  updateAvailability: (dateData) => api.put('/availableDate/updateAvailableDate', dateData),
  deleteAvailability: (dateId) => api.delete(`/availableDate/deleteAvailableDate/${dateId}`),
};

// Case services
export const caseService = {
  createCase: (caseData) => {
    console.log('🔧 Case Service - Creating case:');
    console.log('📡 API Base URL:', BASE_URL);
    console.log('📋 Payload:', caseData);
    return api.post('/cases/createCase', caseData);
  },
  getUserCases: async () => {
    try {
      const response = await api.get('/cases/getUserCase');
      // Ensure response.data is always defined
      if (!response.data) {
        response.data = { cases: [] };
      }
      return response;
    } catch (error) {
      console.error('Error in getUserCases:', error);
      throw error;
    }
  },
  getLawyerCases: async () => {
    try {
      const response = await api.get('/cases/getLawyerCase');
      // Ensure response.data is always defined
      if (!response.data) {
        response.data = { cases: [] };
      }
      return response;
    } catch (error) {
      console.error('Error in getLawyerCases:', error);
      throw error;
    }
  },
  updateCase: (caseId, caseData) => api.put(`/cases/updateCase/${caseId}`, caseData),
  deleteCase: (caseId) => api.delete(`/cases/deleteCase/${caseId}`),
  // Additional method for lawyer stats if needed
  getLawyerStats: () => api.get('/cases/getLawyerStats'),
};

// Utility functions
export const tokenUtils = {
  setToken: async (token) => {
    try {
      await AsyncStorage.setItem('token', token);
    } catch (error) {
      console.log('Error saving token:', error);
    }
  },

  getToken: async () => {
    try {
      return await AsyncStorage.getItem('token');
    } catch (error) {
      console.log('Error getting token:', error);
      return null;
    }
  },

  removeToken: async () => {
    try {
      await AsyncStorage.removeItem('token');
    } catch (error) {
      console.log('Error removing token:', error);
    }
  },
};

// Image utility functions
export const imageUtils = {
  // Check if image URL is valid for mobile display
  isValidImageUrl: (imageUrl) => {
    if (!imageUrl) return false;
    if (typeof imageUrl !== 'string') return false;
    if (imageUrl.includes('blob:')) return false; // Blob URLs don't work in mobile
    if (!imageUrl.startsWith('http')) return false; // Must be HTTP/HTTPS
    return true;
  },

  // Get image source object for React Native Image component
  getImageSource: (imageUrl, fallbackUri = null) => {
    if (imageUtils.isValidImageUrl(imageUrl)) {
      return { uri: imageUrl };
    }
    return fallbackUri ? { uri: fallbackUri } : null;
  },

  // Log image loading errors
  logImageError: (lawyerName, error) => {
    console.log(`Profile image load error for lawyer: ${lawyerName}`, error?.nativeEvent?.error || error);
  },

  // Log successful image loads
  logImageSuccess: (lawyerName) => {
    console.log(`Profile image loaded successfully for: ${lawyerName}`);
  },
};

// Test function for debugging availability API
export const testAvailabilityAPI = async (lawyerId) => {
  try {
    const token = await tokenUtils.getToken();
    console.log('🔍 Testing Availability API:');
    console.log('Token available:', token ? 'Yes (length: ' + token.length + ')' : 'No');
    
    if (token) {
      console.log('Token preview:', token.substring(0, 50) + '...');
    }
    
    // Test with provided lawyer ID or use a sample one
    const testLawyerId = lawyerId || '68bf98f944a4e07e53b07695'; // From the log output
    console.log('Testing with lawyer ID:', testLawyerId);

    const response = await availabilityService.getAvailability(testLawyerId);
    
    if (response.status === 404) {
      console.log('📅 API test result: No availability data exists for this lawyer (404)');
      console.log('This is normal - it means the lawyer hasn\'t set up availability yet');
      return { success: true, message: 'API working - no availability data found (404)', data: [] };
    }
    
    console.log('✅ Availability API test successful!');
    console.log('Response status:', response.status);
    console.log('Response data:', response.data);
    
    return { success: true, data: response.data };
  } catch (error) {
    console.log('❌ Availability API test failed:');
    console.log('Error message:', error.message);
    console.log('Error status:', error.response?.status);
    console.log('Error data:', error.response?.data);
    return { success: false, error: error.message };
  }
};

// Notification services
export const notificationService = {
  getLawyerNotifications: async () => {
    try {
      const response = await api.get('/cases/getLawyerNotifications');
      if (!response.data) {
        response.data = { notifications: [] };
      }
      return response;
    } catch (error) {
      console.error('Error in getLawyerNotifications:', error);
      throw error;
    }
  },
  markAsRead: (notificationId) => api.put(`/cases/markNotificationAsRead/${notificationId}`),
  getUnreadCount: async () => {
    try {
      const response = await api.get('/cases/getUnreadNotificationCount');
      return response;
    } catch (error) {
      console.error('Error in getUnreadCount:', error);
      throw error;
    }
  },
};

export default api;
