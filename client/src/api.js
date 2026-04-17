import axios from 'axios';

const API_BASE = 'http://localhost:5000/api';

const http = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

http.interceptors.request.use((config) => {
  const token = localStorage.getItem('ai-auth-token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const register = (payload) => http.post('/auth/register', payload);
export const login = (payload) => http.post('/auth/login', payload);
export const getMe = () => http.get('/auth/me');
export const getQuestions = () => http.get('/questions');
export const createQuestion = (payload) => http.post('/questions', payload);
export const createSubmission = (formData) => http.post('/submissions', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
export const getSubmissions = () => http.get('/submissions');
export default http;
