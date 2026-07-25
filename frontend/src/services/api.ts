import axios from 'axios';
import type {
  AuthResponse,
  User,
  DashboardStats,
  Resume,
  Analysis,
  JobMatch,
  CompareResult,
} from '../types';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let isRefreshing = false;
let failedQueue: Array<{ resolve: (token: string) => void; reject: (err: unknown) => void }> = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else if (token) {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      if (originalRequest.url?.includes('/auth/login') || originalRequest.url?.includes('/auth/signup') || originalRequest.url?.includes('/auth/refresh')) {
        return Promise.reject(error);
      }

      originalRequest._retry = true;
      const refreshToken = localStorage.getItem('refresh_token');

      if (!refreshToken) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        if (!window.location.pathname.startsWith('/login')) {
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      isRefreshing = true;

      try {
        const { data } = await axios.post<{ access_token: string; refresh_token: string }>(
          '/api/auth/refresh',
          { refresh_token: refreshToken }
        );

        localStorage.setItem('access_token', data.access_token);
        localStorage.setItem('refresh_token', data.refresh_token);

        api.defaults.headers.common.Authorization = `Bearer ${data.access_token}`;
        originalRequest.headers.Authorization = `Bearer ${data.access_token}`;

        processQueue(null, data.access_token);
        return api(originalRequest);
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        if (!window.location.pathname.startsWith('/login')) {
          window.location.href = '/login';
        }
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export const authApi = {
  signup: (data: { email: string; full_name: string; password: string }) =>
    api.post<AuthResponse>('/auth/signup', data),
  login: (data: { email: string; password: string }) =>
    api.post<AuthResponse>('/auth/login', data),
  refreshToken: (refresh_token: string) =>
    api.post<{ access_token: string; refresh_token: string }>('/auth/refresh', { refresh_token }),
  me: () => api.get<User>('/auth/me'),
  forgotPassword: (email: string) =>
    api.post<{ message: string }>('/auth/forgot-password', { email }),
  resetPassword: (token: string, new_password: string) =>
    api.post<{ message: string }>('/auth/reset-password', { token, new_password }),
};

export const resumeApi = {
  getDashboard: () => api.get<DashboardStats>('/resumes/dashboard'),
  upload: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post<Resume>('/resumes/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  analyze: (id: number) => api.post<Analysis>(`/resumes/${id}/analyze`),
  get: (id: number) => api.get<Resume>(`/resumes/${id}`),
  getAnalyses: (id: number) => api.get<Analysis[]>(`/resumes/${id}/analyses`),
  jobMatch: (id: number, data: { job_description: string; job_title?: string }) =>
    api.post<JobMatch>(`/resumes/${id}/job-match`, data),
  coverLetter: (
    id: number,
    data: { job_description: string; job_title?: string; company_name?: string }
  ) => api.post<{ cover_letter: string }>(`/resumes/${id}/cover-letter`, data),
  rewrite: (id: number, data: { target_role?: string; focus_areas?: string[] }) =>
    api.post<{ rewritten_resume: string }>(`/resumes/${id}/rewrite`, data),
  compare: (resume_id_a: number, resume_id_b: number) =>
    api.post<CompareResult>('/resumes/compare', { resume_id_a, resume_id_b }),
  downloadReport: (id: number) =>
    api.get(`/resumes/${id}/report`, { responseType: 'blob' }),
  delete: (id: number) => api.delete(`/resumes/${id}`),
};

export default api;
