import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for debugging
api.interceptors.request.use(
  (config) => {
    console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

// Migration Jobs API
export const migrationAPI = {
  // Get all migration jobs
  getJobs: () => api.get('/jobs/'),
  
  // Get specific migration job
  getJob: (id) => api.get(`/jobs/${id}/`),
  
  // Upload file and create migration job
  uploadFile: (formData) => 
    api.post('/jobs/', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }),
  
  // Get job history
  getJobHistory: (id) => api.get(`/jobs/${id}/history/`),
  
  // Get status summary
  getStatusSummary: () => api.get('/jobs/status_summary/'),
  
  // Delete job
  deleteJob: (id) => api.delete(`/jobs/${id}/`),
};

// Tables API
export const tablesAPI = {
  // Get all tables
  getTables: () => api.get('/tables/'),
  
  // Get table data
  getTableData: (tableName) => api.get(`/tables/${tableName}/`),
  
  // Delete table
  deleteTable: (tableName) => api.delete(`/tables/${tableName}/delete/`),
};

// Dashboard API
export const dashboardAPI = {
  // Get dashboard statistics
  getStats: () => api.get('/dashboard/'),
};

export default api;